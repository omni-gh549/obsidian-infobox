# Omni Infobox

An Obsidian plugin that renders Wikipedia-style infoboxes from YAML frontmatter, featuring an interactive visual editor and a floating panel pinned to the top-right of the reading and editing panes.

## Features

- Frontmatter-driven: no special syntax in note body required
- In-note visual editor for updating fields, tags, and images without writing raw YAML
- Supports supertitle, title, subtitle, images, captions, tags, and key-value fields
- Single images or multi-image tabbed galleries with custom tab labels and captions
- Drag-and-drop reordering for fields, sections, and tags
- Smart list formatting: YAML arrays, multiline bullets, pipes (`|`), and commas (`,`) automatically render as bulleted lists
- Supports internal wikilinks with aliases throughout titles, captions, and fields
- Tag integration with add, remove, reorder, and toggle visibility
- Automatic light/dark theme support
- Optional per-note colors and integration with Style Settings
- Reusable infobox templates stored as ordinary vault notes
- Works on desktop and mobile

## Installation

### Manual

1. Download `main.js`, `styles.css`, and `manifest.json` from the [latest release](../../releases/latest)
2. Copy them into `.obsidian/plugins/omni-infobox/` inside your vault
3. Enable the plugin in **Settings → Community Plugins**

### Community Plugins

Search for **Omni Infobox** in the Obsidian community plugin browser.

## Usage

### Command Palette

Open the Command Palette (`Ctrl/Cmd + P`) to access:

- **Omni Infobox: Add infobox** — initializes an infobox on the current note, or opens the editor if one already exists
- **Omni Infobox: Remove Infobox** — removes the `infobox` block from frontmatter entirely (only available when the note has an infobox)
- **Omni Infobox: Insert infobox template** — imports an infobox from a template note; asks before replacing an existing infobox

### Templates

Open an infobox's editor and choose **Save as template**. Enter a name to save a copy of its sections, labels, values, images, tags, and colors in the **Infobox templates** vault folder. Existing templates are never overwritten. You can edit these template notes like any other note, including clearing example field values.

On another note, run **Insert infobox template** and choose a template. The imported title becomes the destination note's name. The note body and other frontmatter properties are preserved. Templates are independent copies: editing one does not change infoboxes already imported from it.

Change the template folder under **Settings → Omni Infobox**. You can also place existing notes with an `infobox:` block in that folder, including subfolders. This works alongside Obsidian's core Templates plugin; it does not require it.

### Colors and layout

Expand **Colors** in the infobox editor to set an optional card background, text, section background, section text, and border color. Use hex colors such as `#e6f0e9` or `#315b43`; clear a value to return to the theme default. For vault-wide colors, install the optional [Style Settings plugin](https://github.com/community-archive/obsidian-style-settings) and open its **Omni Infobox** section, with separate light and dark colors. Per-note colors take precedence.

The same values can be stored in frontmatter:

```yaml
infobox:
  title: Character
  colors:
    background: '#e6f0e9'
    text: '#203329'
    section: '#315b43'
    sectionText: '#ffffff'
    border: '#a3baa9'
  fields:
    - section: Identity
    - Name: Example
```

On wide panes the infobox is pinned beside the note. Only as much width is set aside as the card needs to stay clear of your text: with readable line length on and a wide window, usually none. On phones, and on panes narrower than 840 CSS pixels such as tablets in portrait, the card sits at the top of the note and scrolls away with it. Resizing panes or switching between Reading view, Live Preview, and Source mode updates placement automatically. You can select and copy text in the card, but a selection cannot run from the card into the note, so typing in the note never replaces text you did not select.

### Visual editor

Every rendered infobox includes an **Edit** button at the bottom of the panel. Clicking it opens a modal where you can:

- Edit the supertitle, title, and subtitle
- Add, remove, and drag-and-drop reorder tags
- Manage images, browse vault image files, and edit tab labels and captions
- Add section dividers and data fields with multiline text support
- Drag-and-drop or use arrow buttons to reorder fields and sections

Changes save back to the note's YAML frontmatter automatically. On phones and tablets each field's value gets its own full-width line, so it stays easy to edit.

### YAML frontmatter

Add an `infobox:` block to your note's YAML frontmatter:

```yaml
---
infobox:
  supertitle: Historical Figure
  title: Albert Einstein
  subtitle: Theoretical Physicist
  images:
    - label: Portrait
      image: einstein.jpg
      caption: Photograph from [[1921]]
    - label: Lecture
      image: "[[einstein-lecture.jpg]]"
      caption: Einstein giving a lecture
  tags: [science, physics]
  showTags: true
  fields:
    - section: Personal
    - Born: March 14, 1879
    - Died: April 18, 1955
    - Nationality: [[Germany|German]] / [[United States|American]]
    - section: Career
    - Field: Theoretical physics
    - Known for: General relativity | Special relativity | Photoelectric effect
    - Awards: Nobel Prize in Physics (1921)
---
```

### Frontmatter fields

| Key | Type | Description |
|---|---|---|
| `supertitle` | string | Optional italicized header rendered above the main title |
| `title` | string | Bold heading at the top of the card |
| `subtitle` | string | Italic line below the title |
| `image` | string | A single filename or URL. Supports `[[wikilinks]]` and `![[wikilinks]]` |
| `caption` | string | Small italic text below a single `image` |
| `images` | list | Image gallery entries, each with `image` and optional `label` and `caption` |
| `imageProperty` | string | Name of a note property to take the image from when `image`/`images` are empty (see [Images](#images)) |
| `tags` | list/string | Optional tags to show in the infobox. Falls back to the note's frontmatter and inline tags |
| `showTags` | boolean | Set to `false` to hide tags for a note |
| `fields` | list | Array of single-key objects (see below) |

Text values in `title`, `subtitle`, `caption`, section headers, field labels, and field values can include internal links such as `[[Mondstadt]]` or `[[Knights of Favonius|the Knights]]`. Quote values that begin with a wikilink, especially when text follows it:

```yaml
  - Ancestors: "[[Marlow Sonners]] (maternal great-grandmother, deceased)"
```

An unquoted `[[link]]` is interpreted as a YAML array, and adding text after it makes the YAML invalid. For this specific error, the plugin offers **Add YAML quotes** in place of the infobox. This repairs the values only when the resulting frontmatter parses successfully; it preserves the note body. Other YAML errors must be corrected manually.

### Fields list

Each item in `fields` is a single-key YAML object:

- **Regular row**: any key/value pair renders as a label + value row
- **Section header**: use the key `section` to insert a divider with a category label

```yaml
fields:
  - section: Category Name   # renders as a section divider
  - Label: Value             # renders as a data row
```

Field values containing multiple items are automatically rendered as a bulleted list:

- YAML lists: `Known for: [General relativity, Special relativity]`
- Multiline strings with `- ` bullets
- Pipe-separated: `Known for: General relativity | Special relativity`
- Comma-separated: `Known for: General relativity, Special relativity`

Putting items on separate lines without `- ` bullets renders them on separate lines without bullets (including multi-line internal links, which are stored under `lines:` so Obsidian's graph and backlinks still index each link).

Delimiters inside wikilinks (such as alias pipes or commas) are preserved and will not split the link.

For titled groups of lists inside one field, use Markdown headings and bullets in a YAML block scalar. These can also be entered directly in the visual editor's value box:

```yaml
fields:
  - Aliases: |
      #### Codenames
      - Black King
      - Iron God

      #### Nicknames
      - Armored Avenger
      - [[Golden Boy]]
```

Each heading becomes a compact divider within the value column, with its list underneath. Inside a block scalar, wikilinks do not need YAML quotes.

### Images

Images can be specified as:
- A plain filename: `image: einstein.jpg` (resolved via vault)
- A wikilink: `image: "[[einstein.jpg]]"` or `image: "![[einstein.jpg]]"`
- A remote URL: `image: https://example.com/photo.jpg`

For a gallery, use `images` instead of `image`. With more than one entry, the infobox shows image tabs:

```yaml
images:
  - label: Portrait
    image: "[[einstein.jpg]]"
    caption: Photograph from 1921
  - label: Lecture
    image: "[[einstein-lecture.jpg]]"
    caption: Einstein giving a lecture
```

#### Images from note properties

An infobox can show an image stored in one of the note's own properties, for example one filled in by Dataview, Templater, or another plugin. Set a default property name under **Settings → Omni Infobox → Image property** (for example `cover`), or pick a property for one infobox in its editor under **Images → Image property**, which is saved as `imageProperty`:

```yaml
---
cover: "[[einstein.jpg]]"
infobox:
  title: Albert Einstein
  imageProperty: cover   # optional; overrides the default from settings
---
```

The property can hold a filename, `[[link]]`, `![[embed]]`, Markdown image, URL, or a list of these (shown as a gallery). The property name is matched case-insensitively. Images set directly with `image` or `images` always take precedence.

### Troubleshooting

**Properties shows a "Type mismatch" warning on `infobox`.** The infobox is a nested object, which Obsidian's Properties panel cannot display. If the `infobox` property was given a type such as Text, Properties shows a warning that offers to "Display as text". Choose **Cancel**: choosing **Update** and then editing the value replaces the whole infobox with the text `[object Object]`. If that has already happened, the infobox area shows **Restore infobox**, which puts back the last version shown since Obsidian started. Notes changed before that can be recovered with Obsidian's core **File recovery** plugin.

## Contributing

Issues and pull requests are welcome.

Run `npm ci` and `npm test` for regression tests. For real-app checks, use a disposable vault named `test-vault` with the plugin installed, start Obsidian with a separate `--user-data-dir` and `--remote-debugging-port=9237`, then run `npm run test:obsidian`. Set `OBSIDIAN_CDP` to use another debugging URL. The smoke test refuses to run against other vault names; it creates `Smoke*.md` notes and a template in this test vault. Enable Style Settings there to include its integration checks. Screenshots are written to `output/playwright` (or `OBSIDIAN_TEST_OUTPUT`). No debugging connection is needed for normal plugin use.

## License

MIT see [LICENSE](LICENSE)
