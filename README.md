# Status Bar Dynamic Items Plugin

A powerful Obsidian plugin that adds customizable status bar items with dynamic templates. Display dates, times, note statistics, vault information, progress bars, and much more in your status bar using a simple template syntax.

## Features

### Dynamic Content

-   **Date & Time**: Current date/time, day names, week numbers, countdowns, session time
-   **Note Info**: Word count, character count, file size, creation/modification dates, tags, backlinks
-   **Vault Stats**: Vault name, total notes, folder note counts
-   **Progress Tracking**: Visual progress bars with multiple update methods

### Customizable Styling

-   **7 Style Options**: Default, Highlighted, Green, Red, Blue, Orange, Purple
-   **Theme Integration**: Uses your Obsidian theme colors by default
-   **Per-item Configuration**: Each status bar item can have its own style

### Smart Progress Bars

-   **Auto-updating**: Checkbox completion, daily word counts, note word goals
-   **Frontmatter Integration**: Read progress from note properties
-   **Manual Updates**: Right-click context menus with quick increment buttons
-   **Visual Feedback**: Unicode progress bars (████████░░ 80%)

### Interactive Features

-   **Click to Copy**: Left-click any item to copy its value to clipboard
-   **Right-click Menus**: Quick progress updates without opening settings
-   **Keyboard Shortcuts**: Enter/Escape support in dialogs

## Installation

### From Obsidian Community Plugins

1. Open Obsidian Settings → Community Plugins
2. Browse plugins and search for "Status Bar Dynamic Items"
3. Install and enable the plugin

### Manual Installation

1. Download the latest release from GitHub
2. Extract `main.js`, `styles.css`, and `manifest.json`
3. Copy to your vault's `.obsidian/plugins/status-bar-dynamic-items-plugin/` folder
4. Enable the plugin in Community Plugins settings

## Configuration

### Plugin Settings

Access plugin settings through **Settings → Community Plugins → Status Bar Dynamic Items**.

#### Global Settings

-   **Update Interval** (default: 1000ms): How often to refresh dynamic content
-   **Daily Word Count Goal** (default: 1000): Default target for daily writing progress

#### Status Bar Items

Each item has the following configuration options:

-   **Template**: The dynamic template string (see Template Reference below)
-   **Style**: Visual appearance (Default, Highlighted, Green, Red, Blue, Orange, Purple)
-   **Enabled**: Whether the item appears in the status bar

### Adding Items

1. Click "Add Item" in plugin settings
2. Enter your template string (e.g., `{{currentDate:YYYY-MM-DD}}`)
3. Choose a style and ensure it's enabled
4. The item will appear in your status bar immediately

## Template Reference

### Date & Time

```
{{currentDate:YYYY-MM-DD}}     - Current date (e.g., "2024-03-15")
{{currentTime:HH:mm:ss}}       - Current time (e.g., "14:30:25")
{{dayOfWeek}}                  - Day name (e.g., "Friday")
{{monthName}}                  - Month name (e.g., "March")
{{weekNumber}}                 - Week of year (e.g., "11")
{{dayOfYear}}                  - Day number 1-365
{{quarter}}                    - Quarter (e.g., "Q1")
{{countdown:17:00}}            - Time until 5 PM today
{{timeUntil:2024-12-31}}       - Time until specific date
{{sessionTime}}                - Time since Obsidian opened
```

### Current Note

```
{{filename}}                   - Note filename without extension
{{words}}                      - Word count
{{chars}}                      - Character count
{{noteSize}}                   - File size in KB
{{backlinks}}                  - Number of notes linking here
{{tags}}                       - Comma-separated tag list
{{created:YYYY-MM-DD}}         - Note creation date
{{modified:HH:mm}}             - Last modified time
```

### Vault Information

```
{{vaultName}}                  - Current vault name
{{vaultSize}}                  - Total notes in vault
{{folderNotes}}                - Notes in current note's folder
```

### Progress Bars

```
{{progress:checklist}}                          - Checkbox completion (auto-updating)
{{progress:daily-words:2000}}                   - Daily word count progress
{{progress:note-words:1000}}                    - Current note word goal
{{progress:frontmatter:goal:current}}           - From note properties
{{progress:manual:100:75}}                      - Manual (right-click to update)
```

### Format Codes

Date/time templates support these format codes:

-   `YYYY` - Full year (2024)
-   `MM` - Month (01-12)
-   `DD` - Day (01-31)
-   `HH` - Hour (00-23)
-   `mm` - Minute (00-59)
-   `ss` - Second (00-59)

## Progress Bar Usage

### Automatic Progress

-   **Checklist**: Automatically tracks `- [ ]` and `- [x]` checkboxes in current note
-   **Daily Words**: Tracks words written across all notes, resets daily
-   **Note Words**: Shows progress toward word count goal for current note
-   **Frontmatter**: Reads from note properties like `goal: 100` and `current: 45`

### Manual Progress

Right-click any manual progress item for quick updates:

-   **Quick Actions**: +1, +5, +10, -1, Reset
-   **Set Dialog**: Enter precise values
-   **No Settings Required**: Updates save automatically

### Frontmatter Example

Add to your note's frontmatter:

```yaml
---
goal: 50
current: 32
---
```

Then use: `{{progress:frontmatter:goal:current}}` → `██████░░░░ 32/50`

## Development

### Prerequisites

-   Node.js v16 or higher
-   npm or yarn
-   Git

### Setup

After cloning this repository...

```bash
# Navigate to the plugin directory
cd obsidian-status-bar-dynamic-items-plugin

# Install dependencies
npm install

# Start development mode (watches for changes)
npm run dev
```

### Building

```bash
# Type check and build for production
npm run build

# Version bump (updates manifest.json and versions.json)
npm run version
```

### Testing

For manual testing:

1. Copy `main.js`, `styles.css`, and `manifest.json` to your vault's plugin folder
2. Reload Obsidian (Ctrl/Cmd + R)
3. Enable the plugin in Community Plugins

### Project Structure

-   `main.ts` - Main plugin code with template engine and status bar management
-   `manifest.json` - Plugin metadata and requirements
-   `styles.css` - Plugin-specific styling
-   `esbuild.config.mjs` - Build configuration
-   `tsconfig.json` - TypeScript configuration

### Code Style

-   Run `eslint main.ts` to check code quality
-   Follow existing patterns for consistency
-   Add TypeScript types for new features

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch
5. Open a Pull Request

### Ideas for Contributions

-   New template variables (system stats, weather, etc.)
-   Additional progress bar types
-   Performance optimizations
-   UI/UX improvements
-   Bug fixes and edge cases

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for version history and changes.
