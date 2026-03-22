import { Plugin, WorkspaceLeaf, ItemView, Notice, TFile, App } from 'obsidian';

interface PluginTemplateSettings {
  homepagePath: string;
  showNoteList: boolean;
  showCalendar: boolean;
  showQuickAccess: boolean;
  showTodoList: boolean;
  customStyles: boolean;
  todoCachePath: string;
  todoShowCompleted: boolean;
  todoDefaultPriority: 'high' | 'medium' | 'low';
}

// Todo data models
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

const DEFAULT_SETTINGS: PluginTemplateSettings = {
  homepagePath: '',
  showNoteList: true,
  showCalendar: true,
  showQuickAccess: true,
  showTodoList: true,
  customStyles: false,
  todoCachePath: '00-SystemData/jhua-hpage-todos.json',
  todoShowCompleted: false,
  todoDefaultPriority: 'medium'
};

// Todo Manager class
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
    
    // Ensure directory exists
    const dirPath = this.cachePath.substring(0, this.cachePath.lastIndexOf('/'));
    if (dirPath) {
      try {
        await this.app.vault.createFolder(dirPath);
      } catch (e) {
        // Folder might already exist
      }
    }

    const file = this.app.vault.getAbstractFileByPath(this.cachePath);
    if (file instanceof TFile) {
      await this.app.vault.modify(file, content);
    } else {
      await this.app.vault.create(this.cachePath, content);
    }
  }

  async addTodo(text: string, priority: 'high' | 'medium' | 'low' = 'medium', dueDate?: string): Promise<TodoItem> {
    const cache = await this.loadCache();
    const newTodo: TodoItem = {
      id: `todo-${Date.now()}`,
      text,
      completed: false,
      priority,
      dueDate,
      createdDate: new Date().toISOString(),
      tags: [],
      notes: ''
    };
    cache.todos.push(newTodo);
    await this.saveCache(cache);
    return newTodo;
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

  async getTodos(): Promise<TodoItem[]> {
    const cache = await this.loadCache();
    return cache.todos.sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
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

export default class PluginTemplate extends Plugin {
  settings: PluginTemplateSettings;
  todoManager: TodoManager;

  async onload() {
    await this.loadSettings();
    
    // Initialize todo manager
    this.todoManager = new TodoManager(this.app, this.settings.todoCachePath);

    // Register homepage view
    this.registerView('plugin-template-view', (leaf) => 
      new HomepageView(leaf, this));

    // Add ribbon icon
    this.addRibbonIcon('home', 'Open Homepage', () => this.openHomepage());

    // Add command
    this.addCommand({
      id: 'open-homepage',
      name: 'Open Homepage',
      hotkeys: [{ modifiers: ['Mod', 'Shift'], key: 'h' }],
      callback: () => this.openHomepage()
    });

    // Add todo commands
    this.addCommand({
      id: 'add-todo',
      name: 'Add Todo',
      hotkeys: [{ modifiers: ['Mod'], key: 'n' }],
      callback: () => this.showAddTodoModal()
    });

    // Register settings tab
    this.addSettingTab(new HomepageSettingsTab(this.app, this));

    console.log('Plugin Template loaded');
  }

  async openHomepage() {
    const leaf = this.app.workspace.getLeaf(false);
    await leaf.setViewState({ type: 'plugin-template-view', active: true });
  }

  showAddTodoModal() {
    // Simple prompt for now - can be enhanced with a modal
    const text = prompt('Enter todo text:');
    if (text) {
      this.todoManager.addTodo(text, this.settings.todoDefaultPriority);
      new Notice('Todo added!');
    }
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}

class HomepageView extends ItemView {
  plugin: PluginTemplate;

  constructor(leaf: WorkspaceLeaf, plugin: PluginTemplate) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return 'plugin-template-view';
  }

  getDisplayText(): string {
    return 'Homepage';
  }

  getIcon(): string {
    return 'home';
  }

  async onOpen() {
    const container = this.containerEl.children[1];
    container.empty();
    container.addClass('homepage-container');

    // Banner Section
    this.renderBanner(container);

    // Todo List Section
    if (this.plugin.settings.showTodoList) {
      await this.renderTodoList(container);
    }

    // Navigation Section
    if (this.plugin.settings.showQuickAccess) {
      this.renderQuickAccess(container);
    }

    // Note List Section
    if (this.plugin.settings.showNoteList) {
      await this.renderNoteList(container);
    }

    // Calendar Section
    if (this.plugin.settings.showCalendar) {
      this.renderCalendar(container);
    }
  }

  renderBanner(container: HTMLElement) {
    const banner = container.createDiv({ cls: 'homepage-banner' });
    banner.createEl('h1', { text: 'Welcome Back!', cls: 'banner-title' });
    
    const now = new Date();
    const dateStr = now.toLocaleDateString('zh-CN', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      weekday: 'long'
    });
    banner.createEl('p', { text: dateStr, cls: 'banner-date' });
  }

  async renderTodoList(container: HTMLElement) {
    const section = container.createDiv({ cls: 'homepage-section todo-section' });
    
    // Header
    const header = section.createDiv({ cls: 'todo-header' });
    header.createEl('h2', { text: '📝 待办事项', cls: 'section-title' });
    
    const actions = header.createDiv({ cls: 'todo-actions' });
    const addBtn = actions.createEl('button', { text: '+ 新增', cls: 'todo-add-btn' });
    addBtn.addEventListener('click', async () => {
      const text = prompt('输入待办事项:');
      if (text) {
        await this.plugin.todoManager.addTodo(text, this.plugin.settings.todoDefaultPriority);
        // Refresh the todo list
        section.empty();
        await this.renderTodoList(container);
      }
    });
    
    // Get todos from cache
    const todos = await this.plugin.todoManager.getTodos();
    
    // Group by priority
    const highPriority = todos.filter(t => t.priority === 'high' && !t.completed);
    const mediumPriority = todos.filter(t => t.priority === 'medium' && !t.completed);
    const lowPriority = todos.filter(t => t.priority === 'low' && !t.completed);
    
    // Render todos
    const todoContainer = section.createDiv({ cls: 'todo-container' });
    
    if (highPriority.length > 0) {
      this.renderTodoGroup(todoContainer, '⏫ 高优先级', highPriority);
    }
    
    if (mediumPriority.length > 0) {
      this.renderTodoGroup(todoContainer, '🔼 中优先级', mediumPriority);
    }
    
    if (lowPriority.length > 0) {
      this.renderTodoGroup(todoContainer, '🔽 低优先级', lowPriority);
    }
    
    if (todos.length === 0) {
      todoContainer.createDiv({ cls: 'todo-empty', text: '暂无待办事项' });
    }
    
    // Statistics
    const stats = section.createDiv({ cls: 'todo-stats' });
    const todayTodos = todos.filter(t => {
      if (!t.dueDate) return false;
      const dueDate = new Date(t.dueDate);
      const today = new Date();
      return dueDate.toDateString() === today.toDateString();
    });
    stats.createEl('span', { 
      text: `📊 统计：待办 ${todos.filter(t => !t.completed).length} 项 · 今日到期 ${todayTodos.length} 项` 
    });
  }

  renderTodoGroup(container: HTMLElement, title: string, todos: TodoItem[]) {
    const group = container.createDiv({ cls: 'todo-group' });
    group.createEl('div', { text: `${title} (${todos.length})`, cls: 'todo-group-title' });
    
    for (const todo of todos) {
      const item = group.createDiv({ cls: 'todo-item' });
      
      // Checkbox
      const checkbox = item.createEl('input', { type: 'checkbox', cls: 'todo-checkbox' });
      checkbox.checked = todo.completed;
      checkbox.addEventListener('change', async () => {
        if (checkbox.checked) {
          await this.plugin.todoManager.completeTodo(todo.id);
          // Refresh
          container.empty();
          const todos = await this.plugin.todoManager.getTodos();
          // Re-render would happen here
          new Notice('待办已完成！');
        }
      });
      
      // Todo text
      const textEl = item.createDiv({ cls: 'todo-text' });
      textEl.createEl('span', { text: todo.text });
      
      // Meta info
      const meta = item.createDiv({ cls: 'todo-meta' });
      if (todo.dueDate) {
        const dueDate = new Date(todo.dueDate);
        const today = new Date();
        const isToday = dueDate.toDateString() === today.toDateString();
        const isOverdue = dueDate < today;
        
        meta.createEl('span', { 
          text: `📅 ${dueDate.toLocaleDateString('zh-CN')}`,
          cls: isToday ? 'todo-due-today' : (isOverdue ? 'todo-overdue' : '')
        });
      }
      
      if (todo.tags.length > 0) {
        meta.createEl('span', { text: `🏷️ ${todo.tags.join(', ')}` });
      }
      
      // Delete button
      const deleteBtn = item.createEl('button', { text: '🗑️', cls: 'todo-delete-btn' });
      deleteBtn.addEventListener('click', async () => {
        if (confirm('确定删除此待办？')) {
          await this.plugin.todoManager.deleteTodo(todo.id);
          // Refresh
          container.empty();
          new Notice('待办已删除');
        }
      });
    }
  }

  async renderNoteList(container: HTMLElement) {
    const section = container.createDiv({ cls: 'homepage-section' });
    section.createEl('h2', { text: 'Recent Notes', cls: 'section-title' });
    
    const files = this.app.vault.getMarkdownFiles()
      .sort((a, b) => b.stat.mtime - a.stat.mtime)
      .slice(0, 5);
    
    const list = section.createDiv({ cls: 'note-list' });
    
    for (const file of files) {
      const item = list.createDiv({ cls: 'note-list-item' });
      item.createEl('div', { text: file.basename, cls: 'note-title' });
      
      const meta = item.createDiv({ cls: 'note-meta' });
      const mtime = new Date(file.stat.mtime);
      meta.createEl('span', { 
        text: this.formatRelativeTime(mtime),
        cls: 'note-time'
      });
      meta.createEl('span', { 
        text: file.parent?.name || 'Root',
        cls: 'note-folder'
      });
      
      item.addEventListener('click', () => {
        this.app.workspace.openLinkText(file.path, '', true);
      });
    }
  }

  renderCalendar(container: HTMLElement) {
    const section = container.createDiv({ cls: 'homepage-section' });
    section.createEl('h2', { text: 'Calendar', cls: 'section-title' });
    
    const calendarDiv = section.createDiv({ cls: 'calendar-container' });
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    calendarDiv.createEl('h3', { 
      text: `${year}年${month + 1}月`,
      cls: 'calendar-title'
    });
    
    const grid = calendarDiv.createDiv({ cls: 'calendar-grid' });
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    
    // Add empty cells for days before first day of month
    for (let i = 0; i < firstDay; i++) {
      grid.createDiv({ cls: 'calendar-day empty' });
    }
    
    // Add days
    for (let i = 1; i <= daysInMonth; i++) {
      const dayEl = grid.createDiv({ cls: 'calendar-day', text: i.toString() });
      if (i === now.getDate()) {
        dayEl.addClass('today');
      }
      
      // Click to open daily note
      dayEl.addEventListener('click', () => {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        // You can customize this to open your daily notes
        new Notice(`Opening daily note for ${dateStr}`);
      });
    }
  }

  renderQuickAccess(container: HTMLElement) {
    const section = container.createDiv({ cls: 'homepage-section' });
    section.createEl('h2', { text: 'Quick Access', cls: 'section-title' });
    
    const grid = section.createDiv({ cls: 'quick-access-grid' });
    
    const defaultItems = [
      { icon: '📁', name: 'Inbox', path: '00-Inbox' },
      { icon: '📝', name: 'Notes', path: '01-Notes' },
      { icon: '📚', name: 'Resources', path: '02-Resources' },
      { icon: '🗑️', name: 'Archive', path: '03-Archive' }
    ];
    
    for (const item of defaultItems) {
      const accessItem = grid.createDiv({ cls: 'quick-access-item' });
      accessItem.createEl('div', { cls: 'quick-access-icon', text: item.icon });
      accessItem.createEl('div', { cls: 'quick-access-name', text: item.name });
      
      accessItem.addEventListener('click', () => {
        this.app.workspace.openLinkText(item.path, '', true);
      });
    }
  }

  formatRelativeTime(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return date.toLocaleDateString('zh-CN');
  }
}

import { App, PluginSettingTab, Setting } from 'obsidian';

class HomepageSettingsTab extends PluginSettingTab {
  plugin: PluginTemplate;

  constructor(app: App, plugin: PluginTemplate) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'Homepage Settings' });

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
