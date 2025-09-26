# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the Status Bar Dynamic Items plugin for Obsidian. It allows users to add customizable status bar items with dynamic templates that can display dates, times, note information, vault statistics, countdowns, and more using a simple DSL syntax.

## Development Commands

```bash
# Install dependencies
npm install

# Development build with watch mode
npm run dev

# Production build with type checking
npm run build

# Version bump (updates manifest.json and versions.json)
npm run version

# Linting (requires global eslint installation)
npm install -g eslint
eslint main.ts
```

## Architecture

- **Entry Point**: `main.ts` - Contains the main plugin class with lifecycle methods
- **Build System**: esbuild configured in `esbuild.config.mjs`
- **Plugin Manifest**: `manifest.json` - Defines plugin metadata and requirements
- **Styles**: `styles.css` - Optional plugin-specific styling
- **TypeScript Config**: `tsconfig.json` - TypeScript compiler settings

### Key Files

- `main.ts` - Plugin implementation with template engine and status bar management
- `manifest.json` - Plugin metadata (id: status-bar-dynamic-items-plugin)
- `package.json` - Dependencies and build scripts
- `styles.css` - Plugin-specific styling for status bar items and settings
- `esbuild.config.mjs` - Build configuration

## Plugin Structure

The plugin includes:
- **StatusBarPlugin**: Main plugin class managing status bar items
- **StatusBarItem**: Interface for configurable status bar items
- **Template Engine**: DSL processor for dynamic content ({{expression}} syntax)
- **Settings UI**: Management interface for adding/editing/removing items
- **Update Loop**: Configurable interval for refreshing dynamic content

## Template Syntax

The plugin supports a simple DSL with `{{expression}}` syntax:

### Time Functions
- `{{currentDate:YYYY-MM-DD}}` - Current date with custom format
- `{{currentTime:HH:mm:ss}}` - Current time with custom format
- `{{weekNumber}}` - Current week number
- `{{countdown:17:00}}` - Countdown to specific time (5 PM today)

### Note Functions
- `{{words}}` - Word count of active note
- `{{chars}}` - Character count of active note
- `{{created:YYYY-MM-DD}}` - Note creation date
- `{{modified:HH:mm}}` - Note last modified time
- `{{filename}}` - Current note filename

## Build Output

- `main.js` - Bundled plugin code (generated, not committed)
- All dependencies are bundled into main.js
- Plugin requires `main.js`, `manifest.json`, and optional `styles.css` for installation

## Testing

Manual testing requires copying build artifacts to:
```
<vault>/.obsidian/plugins/<plugin-id>/
```

Then reload Obsidian and enable the plugin in Community plugins settings.

## Important Notes

- Plugin uses `registerInterval()` for proper cleanup of update timers
- Status bar items don't work on mobile (Obsidian limitation)
- Word/character counts use editor content (requires active MarkdownView)
- File dates use filesystem timestamps (creation/modification time)
- All external dependencies are bundled (no runtime dependencies)
- Template expressions that don't match known functions are returned as-is

## Configuration

- Default update interval: 1000ms (1 second)
- Users can add unlimited status bar items through settings
- Each item can be individually enabled/disabled
- Templates support plain text mixed with template expressions