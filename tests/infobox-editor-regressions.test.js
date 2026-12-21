const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

class Element {
    constructor() { this.children = []; }
    empty() { this.children = []; }
    createEl(tag, options = {}) {
        const child = new Element();
        Object.assign(child, { tag, options });
        this.children.push(child);
        return child;
    }
    createDiv(options) { return this.createEl('div', options); }
    addEventListener() {}
}

const pending = new Set();
const sandbox = {
    module: { exports: {} },
    document: { createTextNode: text => ({ type: 'text', text: String(text) }) },
    require: () => ({
        Plugin: class {},
        Modal: class { setTitle() {} },
        debounce: fn => {
            let args;
            const invoke = () => fn(...args);
            const wrapped = (...values) => { args = values; pending.add(invoke); };
            wrapped.cancel = () => pending.delete(invoke);
            return wrapped;
        }
    })
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8') +
    '\nmodule.exports.Editor = InfoboxEditModal;', sandbox);
const Plugin = sandbox.module.exports;
const Editor = Plugin.Editor;

test('debounced edits to different details all survive the save', async () => {
    const frontmatter = { infobox: { title: 'Old', subtitle: 'Old subtitle' }, unrelated: true };
    const editor = new Editor({}, {}, { ...frontmatter.infobox });
    editor.app = { fileManager: { processFrontMatter: async (_, cb) => cb(frontmatter) } };
    editor.currentData.title = 'New';
    editor.debouncedSave('title', 'New');
    editor.currentData.subtitle = 'New subtitle';
    editor.debouncedSave('subtitle', 'New subtitle');
    assert.equal(pending.size, 1);
    for (const invoke of pending) await invoke();
    pending.clear();
    assert.equal(frontmatter.infobox.title, 'New');
    assert.equal(frontmatter.infobox.subtitle, 'New subtitle');
    assert.equal(frontmatter.unrelated, true);
});

test('editor opens list fields and retains explicit list formatting', () => {
    const editor = new Editor({}, {}, { fields: [{ Roles: ['Engineer', 'Founder'] }, {}] });
    editor.fieldsContainer = new Element();
    editor.renderFieldsEditor();
    const row = editor.fieldsContainer.children[0];
    const value = row.children.find(child => child.tag === 'textarea');
    assert.equal(value.value, '- Engineer\n- Founder');
});

test('multiple links in one field are saved as separate entries for the graph without turning plain lines into bullets (#11, #23)', async () => {
    const frontmatter = {};
    const editor = new Editor({}, {}, {
        fields: [
            { section: 'A, B' },
            { Comma: '[[One]], [[Two]], [[Three]]' },
            { Lines: '[[One]]\n[[Two]]\n[[Three]]' },
            { Bullets: '- [[One]]\n- [[Two]]' },
            { Numbered: '1. [[One]]\n2. [[Two]]' },
            { Mixed: '- [[One]]\n[[Two]]' },
            { Single: '[[One]]' },
            { Text: 'Paris, France' }
        ]
    });
    editor.app = { fileManager: { processFrontMatter: async (_, cb) => cb(frontmatter) } };
    await editor.saveFields();
    const [, comma, lines, bullets, numbered, mixed, single, text] = frontmatter.infobox.fields;
    assert.equal(JSON.stringify(comma.Comma), JSON.stringify(['[[One]]', '[[Two]]', '[[Three]]']));
    assert.equal(JSON.stringify(lines.Lines), JSON.stringify({ lines: ['[[One]]', '[[Two]]', '[[Three]]'] }));
    assert.equal(JSON.stringify(bullets.Bullets), JSON.stringify(['[[One]]', '[[Two]]']));
    assert.equal(JSON.stringify(numbered.Numbered), JSON.stringify(['[[One]]', '[[Two]]']));
    assert.equal(mixed.Mixed, '- [[One]]\n[[Two]]');
    assert.equal(single.Single, '[[One]]');
    assert.equal(text.Text, 'Paris, France');
    assert.equal(frontmatter.infobox.fields[0].section, 'A, B');
});

test('plain multi-line links reopen without bullets, stay unbulleted on re-save, and render without a list (#23)', async () => {
    const frontmatter = {};
    const saved = { fields: [{ Allies: { lines: ['[[Link A]]', '[[Link B|Alias B]]'] } }, { Unquoted: { lines: [['Link C'], ['Link D']] } }] };
    const editor = new Editor({}, {}, saved);
    editor.app = { fileManager: { processFrontMatter: async (_, cb) => cb(frontmatter) } };
    editor.fieldsContainer = new Element();
    editor.renderFieldsEditor();
    const [alliesRow, unquotedRow] = editor.fieldsContainer.children;
    assert.equal(alliesRow.children.find(c => c.tag === 'textarea').value, '[[Link A]]\n[[Link B|Alias B]]');
    assert.equal(unquotedRow.children.find(c => c.tag === 'textarea').value, '[[Link C]]\n[[Link D]]');

    // Saving without touching the field preserves `{ lines: [...] }`.
    await editor.saveFields();
    assert.equal(JSON.stringify(frontmatter.infobox.fields[0].Allies), JSON.stringify({ lines: ['[[Link A]]', '[[Link B|Alias B]]'] }));

    // Rendering creates separate `.infobox-line` elements with links, never a `<ul>`.
    const plugin = new Plugin();
    plugin.app = { workspace: { openLinkText() {} } };
    const parent = new Element();
    parent.appendChild = child => { parent.children.push(child); return child; };
    const attach = el => {
        el.appendChild = child => { el.children.push(child); return child; };
        const origCreateEl = el.createEl.bind(el);
        el.createEl = (tag, options = {}) => attach(origCreateEl(tag, options));
        return el;
    };
    attach(parent);
    plugin.renderFieldValue(parent, frontmatter.infobox.fields[0].Allies, { path: 'Note.md' });
    const valueDiv = parent.children[0];
    assert.equal(valueDiv.children.some(c => c.tag === 'ul'), false);
    const linesDiv = valueDiv.children[0];
    assert.equal(linesDiv.options.cls, 'infobox-lines');
    assert.equal(linesDiv.children.length, 2);
    assert.equal(linesDiv.children[0].options.cls, 'infobox-line');
    assert.equal(linesDiv.children[0].children[0].tag, 'a');
    assert.equal(linesDiv.children[0].children[0].options.text, 'Link A');
    assert.equal(linesDiv.children[1].children[0].tag, 'a');
    assert.equal(linesDiv.children[1].children[0].options.text, 'Alias B');
});
