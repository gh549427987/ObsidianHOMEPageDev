---
name: ObsidianHOMEPageDev
description: Guide for developing Obsidian homepage plugins with visual customization. Use when creating Obsidian plugins that provide custom home pages, dashboard interfaces, or when users want to build personalized Obsidian start pages with note lists, calendars, quick access entries, and custom styles.
---

# Obsidian Homepage Plugin Development

## Overview

Enable rapid development of Obsidian homepage plugins that replace the default start experience. Create visually customized home pages with features like note lists, calendars, quick access entries, and personalized styling - all following Obsidian's official plugin development standards.

## Development Workflow

### Phase 1: Project Initialization

**Goal:** Create a properly structured Obsidian plugin project.

**Input Parameters:**
- `pluginName` - Unique identifier for the plugin (e.g., "my-homepage")
- `displayName` - Human-readable name (e.g., "My Homepage")
- `description` - Brief plugin description

**Project Structure:**
```
plugin-name/
├── manifest.json       # Obsidian plugin manifest
├── versions.json       # API compatibility info
├── package.json        # NPM dependencies
├── tsconfig.json       # TypeScript configuration
├── main.ts             # Plugin entry point
├── styles.css          # Plugin styles
└── src/
    ├── views/          # View components
    ├── settings/       # Settings management
    └── utils/          # Utility functions
```

**Essential Files:**

1. **manifest.json** - Plugin metadata
   ```json
   {
     "id": "plugin-name",
     "name": "Plugin Name",
     "version": "1.0.0",
     "minAppVersion": "0.15.0",
     "description": "Plugin description",
     "author": "Author Name",
     "authorUrl": "https://example.com",
     "isDesktopOnly": false
   }
   ```

2. **package.json** - Build dependencies
   ```json
   {
     "name": "plugin-name",
     "version": "1.0.0",
     "scripts": {
       "dev": "node esbuild.config.mjs",
       "build": "node esbuild.config.mjs production"
     },
     "devDependencies": {
       "obsidian": "latest",
       "typescript": "^5.0.0",
       "esbuild": "^0.17.0",
       "@types/node": "^18.0.0"
     }
   }
   ```

3. **tsconfig.json** - TypeScript configuration
   ```json
   {
     "compilerOptions": {
       "baseUrl": ".",
       "inlineSourceMap": true,
       "inlineSources": true,
       "module": "ESNext",
       "target": "ES6",
       "allowJs": true,
       "noImplicitAny": true,
       "moduleResolution": "node",
       "importHelpers": true,
       "isolatedModules": true,
       "strictNullChecks": true,
       "lib": ["DOM", "ES5", "ES6", "ES7"]
     },
     "include": ["**/*.ts"]
   }
   ```

**Output:** Ready-to-code plugin project with proper structure.

---

### Phase 2: Core Plugin Implementation

**Goal:** Implement the main plugin logic with homepage rendering.

**Homepage Content Options:**
- `noteList` - Recent notes or pinned notes display
- `calendar` - Calendar view with daily notes integration
- `quickAccess` - Quick navigation entries
- `customContent` - User-defined content sections

**Main Entry Point (main.ts):**

```typescript
import { Plugin, WorkspaceLeaf, ItemView } from 'obsidian';

interface HomepageSettings {
  homepagePath: string;
  showNoteList: boolean;
  showCalendar: boolean;
  showQuickAccess: boolean;
  customStyles: boolean;
  quickAccessItems: QuickAccessItem[];
}

interface QuickAccessItem {
  id: string;
  name: string;
  path: string;
  icon: string;
}

const DEFAULT_SETTINGS: HomepageSettings = {
  homepagePath: '',
  showNoteList: true,
  showCalendar: true,
  showQuickAccess: true,
  customStyles: false,
  quickAccessItems: []
};

export default class HomepagePlugin extends Plugin {
  settings: HomepageSettings;

  async onload() {
    await this.loadSettings();

    // Register homepage view
    this.registerView('homepage-view', (leaf) => new HomepageView(leaf, this));

    // Add ribbon icon
    this.addRibbonIcon('home', 'Open Homepage', () => this.openHomepage());

    // Add command
    this.addCommand({
      id: 'open-homepage',
      name: 'Open Homepage',
      callback: () => this.openHomepage()
    });

    // Register settings tab
    this.addSettingTab(new HomepageSettingsTab(this.app, this));
  }

  async openHomepage() {
    const leaf = this.app.workspace.getLeaf(false);
    await leaf.setViewState({ type: 'homepage-view', active: true });
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}

class HomepageView extends ItemView {
  plugin: HomepagePlugin;

  constructor(leaf: WorkspaceLeaf, plugin: HomepagePlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return 'homepage-view';
  }

  getDisplayText(): string {
    return 'Homepage';
  }

  async onOpen() {
    const container = this.containerEl.children[1];
    container.empty();
    container.addClass('homepage-container');

    // Render homepage sections based on settings
    if (this.plugin.settings.showNoteList) {
      await this.renderNoteList(container);
    }
    if (this.plugin.settings.showCalendar) {
      this.renderCalendar(container);
    }
    if (this.plugin.settings.showQuickAccess) {
      this.renderQuickAccess(container);
    }
  }

  async renderNoteList(container: HTMLElement) {
    // Implement note list rendering
  }

  renderCalendar(container: HTMLElement) {
    // Implement calendar rendering
  }

  renderQuickAccess(container: HTMLElement) {
    // Implement quick access rendering
  }
}
```

**Output:** Functional plugin with homepage view and basic features.

---

### Phase 2.5: Todo Cache Management

**Goal:** Implement todo items management with JSON cache storage.

**Why JSON Cache?**
- Independent of note files (no need to scan diary directories)
- Easy to sync and backup (stored in vault's non-hidden directory)
- Fast read/write operations
- Support rich metadata (priority, tags, notes, etc.)

**Cache File Location:**
Default path: `00-SystemData/jhua-hpage-todos.json`

**Data Structure:**

```typescript
interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
  createdDate: string;
  completedDate?: string;
  tags: string[];
  notes: string;
}

interface TodoCache {
  version: string;
  lastUpdated: string;
  todos: TodoItem[];
  completedTodos: TodoItem[];
  settings: {
    showCompleted: boolean;
    completedRetentionDays: number;
    defaultPriority: string;
  };
}
```

**Implementation Example:**

```typescript
class TodoManager {
  private cachePath: string;
  private app: App;

  constructor(app: App, cachePath: string) {
    this.app = app;
    this.cachePath = cachePath;
  }

  async loadCache(): Promise<TodoCache> {
    try {
      const file = this.app.vault.getAbstractFileByPath(this.cachePath);
      if (file instanceof TFile) {
        const content = await this.app.vault.read(file);
        return JSON.parse(content);
      }
    } catch (e) {
      console.log('Todo cache not found, creating new one');
    }
    return this.getDefaultCache();
  }

  async saveCache(cache: TodoCache): Promise<void> {
    cache.lastUpdated = new Date().toISOString();
    const content = JSON.stringify(cache, null, 2);
    
    const file = this.app.vault.getAbstractFileByPath(this.cachePath);
    if (file instanceof TFile) {
      await this.app.vault.modify(file, content);
    } else {
      await this.app.vault.create(this.cachePath, content);
    }
  }

  async addTodo(todo: Omit<TodoItem, 'id' | 'createdDate'>): Promise<void> {
    const cache = await this.loadCache();
    const newTodo: TodoItem = {
      ...todo,
      id: `todo-${Date.now()}`,
      createdDate: new Date().toISOString()
    };
    cache.todos.push(newTodo);
    await this.saveCache(cache);
  }

  async completeTodo(id: string): Promise<void> {
    const cache = await this.loadCache();
    const index = cache.todos.findIndex(t => t.id === id);
    if (index !== -1) {
      const todo = cache.todos.splice(index, 1)[0];
      todo.completed = true;
      todo.completedDate = new Date().toISOString();
      cache.completedTodos.push(todo);
      await this.saveCache(cache);
    }
  }

  async deleteTodo(id: string): Promise<void> {
    const cache = await this.loadCache();
    cache.todos = cache.todos.filter(t => t.id !== id);
    cache.completedTodos = cache.completedTodos.filter(t => t.id !== id);
    await this.saveCache(cache);
  }

  private getDefaultCache(): TodoCache {
    return {
      version: '1.0',
      lastUpdated: new Date().toISOString(),
      todos: [],
      completedTodos: [],
      settings: {
        showCompleted: false,
        completedRetentionDays: 30,
        defaultPriority: 'medium'
      }
    };
  }
}
```

**Output:** Complete todo management system with JSON cache storage.

---

### Phase 3: Settings Management

**Goal:** Create user-friendly settings interface.

**Settings Tab Implementation:**

```typescript
import { App, PluginSettingTab, Setting } from 'obsidian';
import HomepagePlugin from './main';

export class HomepageSettingsTab extends PluginSettingTab {
  plugin: HomepagePlugin;

  constructor(app: App, plugin: HomepagePlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    // Homepage path setting
    new Setting(containerEl)
      .setName('Homepage path')
      .setDesc('Path to the note to use as homepage')
      .addText(text => text
        .setPlaceholder('path/to/note')
        .setValue(this.plugin.settings.homepagePath)
        .onChange(async (value) => {
          this.plugin.settings.homepagePath = value;
          await this.plugin.saveSettings();
        }));

    // Toggle sections
    new Setting(containerEl)
      .setName('Show note list')
      .setDesc('Display recent notes on homepage')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.showNoteList)
        .onChange(async (value) => {
          this.plugin.settings.showNoteList = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Show calendar')
      .setDesc('Display calendar view on homepage')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.showCalendar)
        .onChange(async (value) => {
          this.plugin.settings.showCalendar = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Show quick access')
      .setDesc('Display quick access entries on homepage')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.showQuickAccess)
        .onChange(async (value) => {
          this.plugin.settings.showQuickAccess = value;
          await this.plugin.saveSettings();
        }));

    // Custom styles toggle
    new Setting(containerEl)
      .setName('Custom styles')
      .setDesc('Enable custom styling for homepage')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.customStyles)
        .onChange(async (value) => {
          this.plugin.settings.customStyles = value;
          await this.plugin.saveSettings();
        }));
  }
}
```

**Output:** Complete settings interface with toggles for all features.

---

### Phase 4: Styling

**Goal:** Create visually appealing homepage with optional custom styles.

**Default Styles (styles.css):**

```css
.homepage-container {
  padding: 20px;
  max-width: 800px;
  margin: 0 auto;
}

.homepage-section {
  margin-bottom: 30px;
}

.homepage-section-title {
  font-size: 1.5em;
  font-weight: bold;
  margin-bottom: 15px;
  color: var(--text-normal);
}

.note-list-item {
  padding: 10px;
  margin: 5px 0;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.note-list-item:hover {
  background-color: var(--background-secondary);
}

.quick-access-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 15px;
}

.quick-access-item {
  padding: 20px;
  border-radius: 12px;
  text-align: center;
  cursor: pointer;
  background-color: var(--background-secondary);
  transition: transform 0.2s, box-shadow 0.2s;
}

.quick-access-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.calendar-container {
  /* Calendar specific styles */
}
```

**Output:** Professional-looking homepage with responsive design.

---

### Phase 5: Build and Install

**Goal:** Create build scripts and install to current Obsidian vault.

**Build Configuration (esbuild.config.mjs):**

```javascript
import esbuild from "esbuild";
import process from "process";
import builtins from "builtin-modules";

const banner =
`/*
THIS IS A GENERATED/BUNDLED FILE BY ESBUILD
if you want to view the source, please visit the github repository of this plugin
*/
`;

const prod = (process.argv[2] === "production");

const context = await esbuild.context({
  banner: {
    js: banner,
  },
  entryPoints: ["main.ts"],
  bundle: true,
  external: [
    "obsidian",
    "electron",
    "@codemirror/autocomplete",
    "@codemirror/closebrackets",
    "@codemirror/collab",
    "@codemirror/commands",
    "@codemirror/comment",
    "@codemirror/fold",
    "@codemirror/gutter",
    "@codemirror/highlight",
    "@codemirror/history",
    "@codemirror/language",
    "@codemirror/lint",
    "@codemirror/matchbrackets",
    "@codemirror/panel",
    "@codemirror/rangeset",
    "@codemirror/rectangular-selection",
    "@codemirror/search",
    "@codemirror/state",
    "@codemirror/stream-parser",
    "@codemirror/text",
    "@codemirror/tooltip",
    "@codemirror/view",
    ...builtins],
  format: "cjs",
  target: "es2018",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  outfile: "main.js",
});

if (prod) {
  await context.rebuild();
  process.exit(0);
} else {
  await context.watch();
}
```

**Installation Script:**

Install the compiled plugin to the current Obsidian vault's `.obsidian/plugins/` directory.

**Steps:**
1. Build the plugin: `npm run build`
2. Copy files to `.obsidian/plugins/<plugin-name>/`:
   - main.js
   - manifest.json
   - styles.css
3. Reload Obsidian
4. Enable plugin in Settings → Community Plugins

---

## Input Parameters Summary

| Parameter | Type | Description | Required |
|-----------|------|-------------|----------|
| pluginName | string | Unique plugin identifier | Yes |
| displayName | string | Human-readable name | Yes |
| homepageContent | array | Features: noteList, calendar, quickAccess | Yes |
| customStyles | boolean | Enable custom styling | No |

## Output

- Complete plugin code files:
  - `manifest.json`
  - `main.ts` (or `main.js` compiled)
  - `styles.css`
  - `package.json`
  - `tsconfig.json`
  - `esbuild.config.mjs`
- Settings tab implementation
- Build and install scripts
- README with usage instructions

---

## Common Tasks

### Add a New Quick Access Entry

1. Open Settings → Homepage Plugin → Quick Access
2. Click "Add Entry"
3. Fill in name, path, and icon
4. Save and refresh homepage

### Customize Homepage Layout

1. Enable "Custom Styles" in settings
2. Edit `styles.css` in plugin directory
3. Use CSS variables for theming:
   - `--text-normal`
   - `--background-primary`
   - `--background-secondary`

### Integrate with Daily Notes

1. Enable "Show Calendar" option
2. Configure daily notes path in settings
3. Calendar will link to daily notes automatically

---

## Troubleshooting

### Plugin Not Loading

**Check:**
1. `manifest.json` has correct `id` matching folder name
2. `main.js` exists after build
3. Plugin is enabled in Community Plugins settings
4. No TypeScript errors in console

### Homepage Not Rendering

**Check:**
1. View type is registered correctly
2. `onOpen()` method properly initializes the view
3. Container element exists and is not empty
4. Check Developer Console for errors

### Styles Not Applying

**Check:**
1. `styles.css` exists in plugin folder
2. CSS classes match elements in the view
3. No CSS syntax errors
4. Custom styles toggle is enabled

---

## Resources

### Official Documentation
- [Obsidian API Reference](https://docs.obsidian.md/Reference/TypeScript+API)
- [Plugin Guidelines](https://docs.obsidian.md/Plugins/Releasing/Plugin+guidelines)

### references/
- `obsidian-api-examples.md` - Common API usage patterns
- `best-practices.md` - Plugin development best practices

### assets/
- `plugin-template/` - Complete project template
