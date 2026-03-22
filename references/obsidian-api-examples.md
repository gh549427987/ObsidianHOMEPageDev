# Obsidian API Examples

This document provides common API usage patterns for Obsidian plugin development.

## Plugin Lifecycle

### Basic Plugin Structure

```typescript
import { Plugin } from 'obsidian';

export default class MyPlugin extends Plugin {
  async onload() {
    console.log('Plugin loaded');
    
    // Initialize your plugin here
  }

  onunload() {
    console.log('Plugin unloaded');
    
    // Clean up resources here
  }
}
```

### Settings Management

```typescript
interface MyPluginSettings {
  mySetting: string;
  enableFeature: boolean;
}

const DEFAULT_SETTINGS: MyPluginSettings = {
  mySetting: 'default',
  enableFeature: true
};

export default class MyPlugin extends Plugin {
  settings: MyPluginSettings;

  async onload() {
    await this.loadSettings();
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}
```

## Views

### Creating a Custom View

```typescript
import { ItemView, WorkspaceLeaf } from 'obsidian';

const VIEW_TYPE = 'my-custom-view';

export class MyCustomView extends ItemView {
  constructor(leaf: WorkspaceLeaf) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE;
  }

  getDisplayText(): string {
    return 'My Custom View';
  }

  getIcon(): string {
    return 'star';
  }

  async onOpen() {
    const container = this.containerEl.children[1];
    container.empty();
    container.createEl('h1', { text: 'Hello World' });
  }

  async onClose() {
    // Clean up
  }
}
```

### Registering a View

```typescript
export default class MyPlugin extends Plugin {
  async onload() {
    this.registerView(VIEW_TYPE, (leaf) => new MyCustomView(leaf));
    
    this.addCommand({
      id: 'open-my-view',
      name: 'Open My View',
      callback: () => {
        this.app.workspace.getLeaf().setViewState({
          type: VIEW_TYPE,
          active: true
        });
      }
    });
  }
}
```

## Commands

### Register Commands

```typescript
export default class MyPlugin extends Plugin {
  async onload() {
    // Simple command
    this.addCommand({
      id: 'hello-world',
      name: 'Say Hello',
      callback: () => {
        console.log('Hello!');
      }
    });

    // Command with editor callback
    this.addCommand({
      id: 'insert-date',
      name: 'Insert Current Date',
      editorCallback: (editor, view) => {
        editor.replaceSelection(new Date().toLocaleDateString());
      }
    });

    // Command with check callback
    this.addCommand({
      id: 'toggle-feature',
      name: 'Toggle Feature',
      checkCallback: (checking) => {
        if (checking) {
          return this.featureEnabled;
        }
        this.toggleFeature();
      }
    });
  }
}
```

## Ribbon and Icons

### Add Ribbon Icon

```typescript
export default class MyPlugin extends Plugin {
  async onload() {
    this.addRibbonIcon('star', 'My Action', (evt) => {
      // Called when icon is clicked
      console.log('Ribbon icon clicked');
    });
  }
}
```

### Available Icons

Common Lucide icons:
- `home` - Home icon
- `star` - Star/favorite
- `settings` - Settings gear
- `file-plus` - New file
- `search` - Search
- `calendar` - Calendar
- `check-circle` - Completed
- `folder` - Folder

## File Operations

### Read File

```typescript
// Get file by path
const file = this.app.vault.getAbstractFileByPath('path/to/file.md');

if (file instanceof TFile) {
  const content = await this.app.vault.read(file);
  console.log(content);
}
```

### Write File

```typescript
const file = this.app.vault.getAbstractFileByPath('path/to/file.md');

if (file instanceof TFile) {
  await this.app.vault.modify(file, 'New content');
}
```

### Create File

```typescript
await this.app.vault.create('path/to/new-file.md', '# New File\n\nContent here');
```

### List Files

```typescript
// Get all markdown files
const files = this.app.vault.getMarkdownFiles();

// Get files in folder
const folder = this.app.vault.getAbstractFileByPath('folder/path');
if (folder instanceof TFolder) {
  for (const child of folder.children) {
    if (child instanceof TFile) {
      console.log(child.path);
    }
  }
}
```

### Listen for File Changes

```typescript
export default class MyPlugin extends Plugin {
  async onload() {
    this.registerEvent(
      this.app.vault.on('modify', (file) => {
        if (file instanceof TFile) {
          console.log('File modified:', file.path);
        }
      })
    );

    this.registerEvent(
      this.app.vault.on('create', (file) => {
        if (file instanceof TFile) {
          console.log('File created:', file.path);
        }
      })
    );
  }
}
```

## Editor Operations

### Get Active Editor

```typescript
const view = this.app.workspace.getActiveViewOfType(MarkdownView);
if (view) {
  const editor = view.editor;
  const cursor = editor.getCursor();
  console.log('Cursor position:', cursor);
}
```

### Modify Editor Content

```typescript
// Replace selection
editor.replaceSelection('New text');

// Replace range
editor.replaceRange('New text', { line: 0, ch: 0 }, { line: 0, ch: 5 });

// Insert at cursor
const cursor = editor.getCursor();
editor.replaceRange('Inserted text', cursor);
```

## Modals

### Create a Modal

```typescript
import { App, Modal, Plugin, Setting } from 'obsidian';

class MyModal extends Modal {
  result: string;
  onSubmit: (result: string) => void;

  constructor(app: App, onSubmit: (result: string) => void) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    
    contentEl.createEl('h1', { text: 'My Modal' });
    
    new Setting(contentEl)
      .setName('Enter value')
      .addText(text => text
        .onChange(value => {
          this.result = value;
        }));
    
    new Setting(contentEl)
      .addButton(btn => btn
        .setButtonText('Submit')
        .setCta()
        .onClick(() => {
          this.close();
          this.onSubmit(this.result);
        }));
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}

// Usage
new MyModal(this.app, (result) => {
  console.log('Result:', result);
}).open();
```

## Settings Tab

### Create Settings Tab

```typescript
import { App, PluginSettingTab, Setting } from 'obsidian';

class MySettingsTab extends PluginSettingTab {
  plugin: MyPlugin;

  constructor(app: App, plugin: MyPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName('Setting name')
      .setDesc('Setting description')
      .addText(text => text
        .setPlaceholder('Enter value')
        .setValue(this.plugin.settings.mySetting)
        .onChange(async (value) => {
          this.plugin.settings.mySetting = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Toggle feature')
      .setDesc('Enable or disable feature')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.enableFeature)
        .onChange(async (value) => {
          this.plugin.settings.enableFeature = value;
          await this.plugin.saveSettings();
        }));
  }
}

// Register in plugin
this.addSettingTab(new MySettingsTab(this.app, this));
```

## Notifications

### Show Notice

```typescript
import { Notice } from 'obsidian';

new Notice('Simple notification');
new Notice('Longer notification with timeout', 5000);
```

## Metadata Cache

### Get File Metadata

```typescript
const file = this.app.vault.getAbstractFileByPath('path/to/file.md');
if (file instanceof TFile) {
  const cache = this.app.metadataCache.getFileCache(file);
  
  // Get frontmatter
  if (cache?.frontmatter) {
    console.log('Tags:', cache.frontmatter.tags);
  }
  
  // Get links
  if (cache?.links) {
    for (const link of cache.links) {
      console.log('Link:', link.link);
    }
  }
  
  // Get headings
  if (cache?.headings) {
    for (const heading of cache.headings) {
      console.log('Heading:', heading.heading);
    }
  }
}
```

## Workspace

### Open File

```typescript
const file = this.app.vault.getAbstractFileByPath('path/to/file.md');
if (file instanceof TFile) {
  await this.app.workspace.openLinkText(file.path, '', true);
}
```

### Get Active File

```typescript
const activeFile = this.app.workspace.getActiveFile();
if (activeFile) {
  console.log('Active file:', activeFile.path);
}
```

### Open Leaf

```typescript
// Open in new tab
const leaf = this.app.workspace.getLeaf('tab');
await leaf.openFile(file);

// Open in split
const splitLeaf = this.app.workspace.getLeaf('split', 'vertical');
await splitLeaf.openFile(file);

// Open in current leaf
const currentLeaf = this.app.workspace.getLeaf(false);
await currentLeaf.openFile(file);
```

## Useful Patterns

### Debounced Function

```typescript
let debounceTimer: NodeJS.Timeout;

function debounce(func: () => void, delay: number) {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(func, delay);
}

// Usage
debounce(() => {
  console.log('Debounced!');
}, 300);
```

### Async Queue

```typescript
class AsyncQueue {
  private queue: (() => Promise<void>)[] = [];
  private processing = false;

  async add(task: () => Promise<void>) {
    this.queue.push(task);
    if (!this.processing) {
      await this.process();
    }
  }

  private async process() {
    this.processing = true;
    while (this.queue.length > 0) {
      const task = this.queue.shift();
      if (task) await task();
    }
    this.processing = false;
  }
}
```

### Cache with TTL

```typescript
class Cache<T> {
  private cache = new Map<string, { value: T; expiry: number }>();
  
  get(key: string): T | undefined {
    const item = this.cache.get(key);
    if (!item) return undefined;
    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      return undefined;
    }
    return item.value;
  }
  
  set(key: string, value: T, ttl: number) {
    this.cache.set(key, {
      value,
      expiry: Date.now() + ttl
    });
  }
}
```
