import { App, Plugin, PluginSettingTab, Setting, MarkdownView } from "obsidian";

interface StatusBarItem {
	id: string;
	template: string;
	enabled: boolean;
	style: string;
	progressCurrent?: number;
	progressGoal?: number;
}

interface StatusBarPluginSettings {
	items: StatusBarItem[];
	updateInterval: number;
	dailyWordCountGoal: number;
	lastResetDate: string;
	dailyWordsWritten: number;
}

const DEFAULT_SETTINGS: StatusBarPluginSettings = {
	items: [
		{
			id: "current-date",
			template: "{{currentDate:YYYY-MM-DD}}",
			enabled: true,
			style: "default",
			progressCurrent: 0,
			progressGoal: 100,
		},
	],
	updateInterval: 1000,
	dailyWordCountGoal: 1000,
	lastResetDate: new Date().toDateString(),
	dailyWordsWritten: 0,
};

export default class StatusBarPlugin extends Plugin {
	settings: StatusBarPluginSettings;
	statusBarElements: Map<string, HTMLElement> = new Map();
	updateInterval: number;
	sessionStartTime: Date = new Date();
	initialWordCounts: Map<string, number> = new Map();

	async onload() {
		await this.loadSettings();
		this.renderStatusBarItems();
		this.startUpdateLoop();
		this.addSettingTab(new StatusBarSettingTab(this.app, this));
	}

	onunload() {
		this.clearStatusBarItems();
		if (this.updateInterval) {
			window.clearInterval(this.updateInterval);
		}
	}

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			await this.loadData()
		);
	}

	async saveSettings() {
		await this.saveData(this.settings);
		this.renderStatusBarItems();
	}

	renderStatusBarItems() {
		this.clearStatusBarItems();

		this.settings.items.forEach((item) => {
			if (item.enabled) {
				const element = this.addStatusBarItem();
				element.addClass("status-bar-dynamic-item");
				element.addClass(`style-${item.style}`);
				element.setAttribute("data-item-id", item.id);
				element.style.cursor = "pointer";
				element.title = "Click to copy to clipboard";

				// Left-click to copy
				element.addEventListener("click", (e) => {
					if (e.button !== 0) return; // Only handle left click
					const text = element.getText();
					navigator.clipboard
						.writeText(text)
						.then(() => {
							// Brief visual feedback
							const originalText = element.getText();
							element.setText("Copied!");
							setTimeout(() => {
								element.setText(originalText);
							}, 800);
						})
						.catch(() => {
							// Fallback for older browsers
							const textArea = document.createElement("textarea");
							textArea.value = text;
							document.body.appendChild(textArea);
							textArea.select();
							document.execCommand("copy");
							document.body.removeChild(textArea);
						});
				});

				// Right-click for manual progress
				if (this.hasManualProgress(item.template)) {
					element.title += " • Right-click to update progress";
					element.addEventListener("contextmenu", (e) => {
						e.preventDefault();
						this.showProgressMenu(e, item);
					});
				}

				this.statusBarElements.set(item.id, element);
				this.updateStatusBarItem(item);
			}
		});
	}

	clearStatusBarItems() {
		this.statusBarElements.forEach((element) => {
			element.remove();
		});
		this.statusBarElements.clear();
	}

	startUpdateLoop() {
		if (this.updateInterval) {
			window.clearInterval(this.updateInterval);
		}

		this.updateInterval = window.setInterval(() => {
			this.trackDailyWordCount();
			this.settings.items.forEach((item) => {
				if (item.enabled) {
					this.updateStatusBarItem(item);
				}
			});
		}, this.settings.updateInterval);

		this.registerInterval(this.updateInterval);
	}

	updateStatusBarItem(item: StatusBarItem) {
		const element = this.statusBarElements.get(item.id);
		if (!element) return;

		const text = this.processTemplate(item.template);
		element.setText(text);
	}

	processTemplate(template: string): string {
		return template.replace(/\{\{([^}]+)\}\}/g, (match, expression) => {
			return this.evaluateExpression(expression.trim());
		});
	}

	evaluateExpression(expression: string): string {
		const [func, ...args] = expression.split(":");
		const arg = args.join(":");

		switch (func) {
			case "currentDate":
				return this.formatCurrentDate(arg || "YYYY-MM-DD HH:mm");

			case "currentTime":
				return this.formatCurrentDate(arg || "HH:mm:ss");

			case "weekNumber":
				return this.getCurrentWeekNumber().toString();

			case "countdown":
				return this.getCountdown(arg);

			case "words":
				return this.getCurrentNoteWordCount().toString();

			case "chars":
				return this.getCurrentNoteCharCount().toString();

			case "created":
				return this.getCurrentNoteCreated(arg || "YYYY-MM-DD");

			case "modified":
				return this.getCurrentNoteModified(arg || "YYYY-MM-DD HH:mm");

			case "filename":
				return this.getCurrentNoteFilename();

			case "dayOfWeek":
				return this.getDayOfWeek();

			case "monthName":
				return this.getMonthName();

			case "dayOfYear":
				return this.getDayOfYear().toString();

			case "quarter":
				return this.getQuarter();

			case "vaultName":
				return this.getVaultName();

			case "vaultSize":
				return this.getVaultSize().toString();

			case "noteSize":
				return this.getCurrentNoteSize();

			case "folderNotes":
				return this.getCurrentFolderNotesCount().toString();

			case "timeUntil":
				return this.getTimeUntil(arg);

			case "sessionTime":
				return this.getSessionTime();

			case "backlinks":
				return this.getCurrentNoteBacklinks().toString();

			case "tags":
				return this.getCurrentNoteTags();

			case "progress":
				return this.getProgress(arg);

			default:
				return `{{${expression}}}`;
		}
	}

	formatCurrentDate(format: string): string {
		const now = new Date();

		return format
			.replace("YYYY", now.getFullYear().toString())
			.replace("MM", (now.getMonth() + 1).toString().padStart(2, "0"))
			.replace("DD", now.getDate().toString().padStart(2, "0"))
			.replace("HH", now.getHours().toString().padStart(2, "0"))
			.replace("mm", now.getMinutes().toString().padStart(2, "0"))
			.replace("ss", now.getSeconds().toString().padStart(2, "0"));
	}

	getCurrentWeekNumber(): number {
		const now = new Date();
		const start = new Date(now.getFullYear(), 0, 1);
		const diff = now.getTime() - start.getTime();
		const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
		return Math.ceil((dayOfYear + start.getDay() + 1) / 7);
	}

	getCountdown(target: string): string {
		if (!target) return "0";

		const now = new Date();
		let targetTime: Date;

		if (target.includes(":")) {
			const [hours, minutes] = target.split(":").map(Number);
			targetTime = new Date();
			targetTime.setHours(hours, minutes || 0, 0, 0);

			if (targetTime <= now) {
				targetTime.setDate(targetTime.getDate() + 1);
			}
		} else {
			targetTime = new Date(target);
		}

		const diff = targetTime.getTime() - now.getTime();

		if (diff <= 0) return "0";

		const hours = Math.floor(diff / (1000 * 60 * 60));
		const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

		return `${hours}h ${minutes}m`;
	}

	getCurrentNoteWordCount(): number {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (!view) return 0;

		const editor = view.editor;
		const content = editor.getValue();
		return content.split(/\s+/).filter((word) => word.length > 0).length;
	}

	getCurrentNoteCharCount(): number {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (!view) return 0;

		const editor = view.editor;
		const content = editor.getValue();
		return content.length;
	}

	getCurrentNoteCreated(format: string): string {
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) return "";

		const created = new Date(activeFile.stat.ctime);
		return this.formatDate(created, format);
	}

	getCurrentNoteModified(format: string): string {
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) return "";

		const modified = new Date(activeFile.stat.mtime);
		return this.formatDate(modified, format);
	}

	getCurrentNoteFilename(): string {
		const activeFile = this.app.workspace.getActiveFile();
		return activeFile ? activeFile.basename : "";
	}

	formatDate(date: Date, format: string): string {
		return format
			.replace("YYYY", date.getFullYear().toString())
			.replace("MM", (date.getMonth() + 1).toString().padStart(2, "0"))
			.replace("DD", date.getDate().toString().padStart(2, "0"))
			.replace("HH", date.getHours().toString().padStart(2, "0"))
			.replace("mm", date.getMinutes().toString().padStart(2, "0"))
			.replace("ss", date.getSeconds().toString().padStart(2, "0"));
	}

	getDayOfWeek(): string {
		const days = [
			"Sunday",
			"Monday",
			"Tuesday",
			"Wednesday",
			"Thursday",
			"Friday",
			"Saturday",
		];
		return days[new Date().getDay()];
	}

	getMonthName(): string {
		const months = [
			"January",
			"February",
			"March",
			"April",
			"May",
			"June",
			"July",
			"August",
			"September",
			"October",
			"November",
			"December",
		];
		return months[new Date().getMonth()];
	}

	getDayOfYear(): number {
		const now = new Date();
		const start = new Date(now.getFullYear(), 0, 1);
		const diff = now.getTime() - start.getTime();
		return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
	}

	getQuarter(): string {
		const month = new Date().getMonth();
		return `Q${Math.floor(month / 3) + 1}`;
	}

	getVaultName(): string {
		return this.app.vault.getName();
	}

	getVaultSize(): number {
		return this.app.vault.getMarkdownFiles().length;
	}

	getCurrentNoteSize(): string {
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) return "0 KB";

		const sizeInBytes = activeFile.stat.size;
		const sizeInKB = Math.round((sizeInBytes / 1024) * 100) / 100;
		return `${sizeInKB} KB`;
	}

	getCurrentFolderNotesCount(): number {
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) return 0;

		const folder = activeFile.parent;
		if (!folder) return 0;

		return folder.children.filter((child) => child.name.endsWith(".md"))
			.length;
	}

	getTimeUntil(target: string): string {
		if (!target) return "Invalid date";

		const now = new Date();
		const targetDate = new Date(target);

		if (isNaN(targetDate.getTime())) return "Invalid date";

		const diff = targetDate.getTime() - now.getTime();

		if (diff <= 0) return "Past";

		const days = Math.floor(diff / (1000 * 60 * 60 * 24));
		const hours = Math.floor(
			(diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
		);

		if (days > 0) {
			return `${days}d ${hours}h`;
		} else {
			const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
			return `${hours}h ${minutes}m`;
		}
	}

	getSessionTime(): string {
		const now = new Date();
		const diff = now.getTime() - this.sessionStartTime.getTime();

		const hours = Math.floor(diff / (1000 * 60 * 60));
		const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

		return `${hours}h ${minutes}m`;
	}

	getCurrentNoteBacklinks(): number {
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) return 0;

		// Get all markdown files and count references to current file
		const allFiles = this.app.vault.getMarkdownFiles();
		let backlinkCount = 0;

		allFiles.forEach((file) => {
			if (file === activeFile) return;

			const fileCache = this.app.metadataCache.getFileCache(file);
			if (!fileCache?.links) return;

			fileCache.links.forEach((link) => {
				if (
					link.link === activeFile.basename ||
					link.link === activeFile.path
				) {
					backlinkCount++;
				}
			});
		});

		return backlinkCount;
	}

	getCurrentNoteTags(): string {
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) return "";

		const fileCache = this.app.metadataCache.getFileCache(activeFile);
		const tags = fileCache?.tags || [];

		return tags.map((tag) => tag.tag).join(", ");
	}

	getProgress(arg: string): string {
		if (!arg) return "0%";

		const parts = arg.split(":");
		const type = parts[0];

		switch (type) {
			case "checklist":
				return this.getChecklistProgress();

			case "daily-words":
				const dailyGoal = parts[1]
					? parseFloat(parts[1])
					: this.settings.dailyWordCountGoal;
				return this.getDailyWordProgress(dailyGoal);

			case "note-words":
				const noteGoal = parts[1] ? parseFloat(parts[1]) : 1000;
				return this.getNoteWordProgress(noteGoal);

			case "frontmatter":
				const goalProp = parts[1] || "goal";
				const currentProp = parts[2] || "current";
				return this.getFrontmatterProgress(goalProp, currentProp);

			case "manual":
			default:
				// Handle both "manual:100:75" and legacy "100:75" format
				let goal, current;
				if (type === "manual") {
					goal = parseFloat(parts[1] || "100");
					current = parseFloat(parts[2] || "0");
				} else {
					// Legacy format - first part is goal, second is current
					goal = parseFloat(parts[0] || "100");
					current = parseFloat(parts[1] || "0");
				}

				if (isNaN(goal) || isNaN(current) || goal === 0) return "0%";

				const percentage = Math.min(
					100,
					Math.round((current / goal) * 100)
				);
				const bars =
					"█".repeat(Math.floor(percentage / 10)) +
					"░".repeat(10 - Math.floor(percentage / 10));

				return `${bars} ${percentage}%`;
		}
	}

	getChecklistProgress(): string {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (!view) return "No note";

		const content = view.editor.getValue();
		const checkboxes = content.match(/- \[[ x]\]/g) || [];
		const completed = content.match(/- \[x\]/g) || [];

		if (checkboxes.length === 0) return "No tasks";

		const percentage = Math.round(
			(completed.length / checkboxes.length) * 100
		);
		const bars =
			"█".repeat(Math.floor(percentage / 10)) +
			"░".repeat(10 - Math.floor(percentage / 10));

		return `${bars} ${completed.length}/${checkboxes.length}`;
	}

	getDailyWordProgress(goal: number): string {
		this.checkDailyReset();

		const percentage = Math.min(
			100,
			Math.round((this.settings.dailyWordsWritten / goal) * 100)
		);
		const bars =
			"█".repeat(Math.floor(percentage / 10)) +
			"░".repeat(10 - Math.floor(percentage / 10));

		return `${bars} ${this.settings.dailyWordsWritten}/${goal}`;
	}

	getNoteWordProgress(goal: number): string {
		const currentWords = this.getCurrentNoteWordCount();

		const percentage = Math.min(
			100,
			Math.round((currentWords / goal) * 100)
		);
		const bars =
			"█".repeat(Math.floor(percentage / 10)) +
			"░".repeat(10 - Math.floor(percentage / 10));

		return `${bars} ${currentWords}/${goal}`;
	}

	getFrontmatterProgress(goalProp: string, currentProp: string): string {
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) return "No note";

		const fileCache = this.app.metadataCache.getFileCache(activeFile);
		if (!fileCache?.frontmatter) return "No frontmatter";

		const goal = parseFloat(fileCache.frontmatter[goalProp]) || 100;
		const current = parseFloat(fileCache.frontmatter[currentProp]) || 0;

		const percentage = Math.min(100, Math.round((current / goal) * 100));
		const bars =
			"█".repeat(Math.floor(percentage / 10)) +
			"░".repeat(10 - Math.floor(percentage / 10));

		return `${bars} ${current}/${goal}`;
	}

	checkDailyReset(): void {
		const today = new Date().toDateString();
		if (this.settings.lastResetDate !== today) {
			this.settings.dailyWordsWritten = 0;
			this.settings.lastResetDate = today;
			this.saveSettings();
		}
	}

	trackDailyWordCount(): void {
		const activeFile = this.app.workspace.getActiveFile();
		if (!activeFile) return;

		const currentWords = this.getCurrentNoteWordCount();
		const fileKey = activeFile.path;

		if (!this.initialWordCounts.has(fileKey)) {
			this.initialWordCounts.set(fileKey, currentWords);
			return;
		}

		const initialWords = this.initialWordCounts.get(fileKey) || 0;
		const wordsAdded = Math.max(0, currentWords - initialWords);

		if (wordsAdded > 0) {
			this.checkDailyReset();
			this.settings.dailyWordsWritten += wordsAdded;
			this.initialWordCounts.set(fileKey, currentWords);
			this.saveSettings();
		}
	}

	hasManualProgress(template: string): boolean {
		return (
			/\{\{progress:manual:.*?\}\}/.test(template) ||
			/\{\{progress:\d+:\d+\}\}/.test(template)
		);
	}

	showProgressMenu(event: MouseEvent, item: StatusBarItem): void {
		const menu = document.createElement("div");
		menu.className = "progress-context-menu";
		menu.style.position = "fixed";
		menu.style.left = event.clientX + "px";
		menu.style.top = event.clientY + "px";
		menu.style.backgroundColor = "var(--background-primary)";
		menu.style.border = "1px solid var(--background-modifier-border)";
		menu.style.borderRadius = "6px";
		menu.style.padding = "8px";
		menu.style.zIndex = "1000";
		menu.style.boxShadow = "0 4px 12px rgba(0,0,0,0.3)";
		menu.style.minWidth = "160px";

		// Get current progress values
		const progressMatch = item.template.match(
			/\{\{progress:(?:manual:)?(\d+):(\d+)\}\}/
		);
		const currentGoal = progressMatch ? parseInt(progressMatch[1]) : 100;
		const currentValue = progressMatch ? parseInt(progressMatch[2]) : 0;

		// Quick increment buttons
		const quickActions = [
			{
				label: "+1",
				action: () =>
					this.updateProgressValue(
						item,
						currentGoal,
						currentValue + 1
					),
			},
			{
				label: "+5",
				action: () =>
					this.updateProgressValue(
						item,
						currentGoal,
						currentValue + 5
					),
			},
			{
				label: "+10",
				action: () =>
					this.updateProgressValue(
						item,
						currentGoal,
						currentValue + 10
					),
			},
			{
				label: "-1",
				action: () =>
					this.updateProgressValue(
						item,
						currentGoal,
						Math.max(0, currentValue - 1)
					),
			},
			{
				label: "Set...",
				action: () =>
					this.showProgressDialog(item, currentGoal, currentValue),
			},
			{
				label: "Reset",
				action: () => this.updateProgressValue(item, currentGoal, 0),
			},
		];

		quickActions.forEach((action, index) => {
			const button = document.createElement("button");
			button.textContent = action.label;
			button.style.display = "block";
			button.style.width = "100%";
			button.style.padding = "6px 12px";
			button.style.margin = "2px 0";
			button.style.backgroundColor = "transparent";
			button.style.border = "1px solid var(--background-modifier-border)";
			button.style.borderRadius = "4px";
			button.style.color = "var(--text-normal)";
			button.style.cursor = "pointer";

			button.addEventListener("mouseenter", () => {
				button.style.backgroundColor =
					"var(--background-modifier-hover)";
			});

			button.addEventListener("mouseleave", () => {
				button.style.backgroundColor = "transparent";
			});

			button.addEventListener("click", () => {
				action.action();
				document.body.removeChild(menu);
			});

			menu.appendChild(button);
		});

		// Close menu when clicking elsewhere
		const closeMenu = (e: MouseEvent) => {
			if (!menu.contains(e.target as Node)) {
				document.body.removeChild(menu);
				document.removeEventListener("click", closeMenu);
			}
		};

		document.body.appendChild(menu);
		setTimeout(() => document.addEventListener("click", closeMenu), 100);
	}

	showProgressDialog(
		item: StatusBarItem,
		currentGoal: number,
		currentValue: number
	): void {
		const modal = document.createElement("div");
		modal.style.position = "fixed";
		modal.style.top = "50%";
		modal.style.left = "50%";
		modal.style.transform = "translate(-50%, -50%)";
		modal.style.backgroundColor = "var(--background-primary)";
		modal.style.border = "1px solid var(--background-modifier-border)";
		modal.style.borderRadius = "8px";
		modal.style.padding = "20px";
		modal.style.zIndex = "1001";
		modal.style.boxShadow = "0 8px 24px rgba(0,0,0,0.3)";

		modal.innerHTML = `
			<h3 style="margin-top: 0;">Update Progress</h3>
			<div style="margin: 12px 0;">
				<label style="display: block; margin-bottom: 4px;">Current Value:</label>
				<input type="number" id="progress-current" value="${currentValue}" style="width: 100%; padding: 6px; border: 1px solid var(--background-modifier-border); border-radius: 4px; background: var(--background-primary); color: var(--text-normal);">
			</div>
			<div style="margin: 12px 0;">
				<label style="display: block; margin-bottom: 4px;">Goal:</label>
				<input type="number" id="progress-goal" value="${currentGoal}" style="width: 100%; padding: 6px; border: 1px solid var(--background-modifier-border); border-radius: 4px; background: var(--background-primary); color: var(--text-normal);">
			</div>
			<div style="margin-top: 16px; display: flex; gap: 8px; justify-content: flex-end;">
				<button id="progress-cancel" style="padding: 8px 16px; border: 1px solid var(--background-modifier-border); border-radius: 4px; background: transparent; color: var(--text-normal); cursor: pointer;">Cancel</button>
				<button id="progress-ok" style="padding: 8px 16px; border: 1px solid var(--accent-h); border-radius: 4px; background: var(--accent-h); color: var(--text-on-accent); cursor: pointer;">Update</button>
			</div>
		`;

		const currentInput = modal.querySelector(
			"#progress-current"
		) as HTMLInputElement;
		const goalInput = modal.querySelector(
			"#progress-goal"
		) as HTMLInputElement;
		const cancelBtn = modal.querySelector(
			"#progress-cancel"
		) as HTMLButtonElement;
		const okBtn = modal.querySelector("#progress-ok") as HTMLButtonElement;

		cancelBtn.addEventListener("click", () => {
			document.body.removeChild(modal);
		});

		okBtn.addEventListener("click", () => {
			const newCurrent = parseInt(currentInput.value) || 0;
			const newGoal = parseInt(goalInput.value) || 100;
			this.updateProgressValue(item, newGoal, newCurrent);
			document.body.removeChild(modal);
		});

		currentInput.addEventListener("keydown", (e) => {
			if (e.key === "Enter") okBtn.click();
			if (e.key === "Escape") cancelBtn.click();
		});

		document.body.appendChild(modal);
		currentInput.focus();
		currentInput.select();
	}

	updateProgressValue(
		item: StatusBarItem,
		goal: number,
		current: number
	): void {
		// Update the template string
		const newTemplate = item.template.replace(
			/\{\{progress:(?:manual:)?\d+:\d+\}\}/,
			`{{progress:manual:${goal}:${current}}}`
		);

		item.template = newTemplate;
		this.saveSettings();
	}
}

class StatusBarSettingTab extends PluginSettingTab {
	plugin: StatusBarPlugin;

	constructor(app: App, plugin: StatusBarPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName("Update interval")
			.setDesc("How often to update status bar items (milliseconds)")
			.addText((text) =>
				text
					.setPlaceholder("1000")
					.setValue(this.plugin.settings.updateInterval.toString())
					.onChange(async (value) => {
						const interval = parseInt(value) || 1000;
						this.plugin.settings.updateInterval = interval;
						await this.plugin.saveSettings();
						this.plugin.startUpdateLoop();
					})
			);

		new Setting(containerEl)
			.setName("Daily word count goal")
			.setDesc("Default daily word count target for progress tracking")
			.addText((text) =>
				text
					.setPlaceholder("1000")
					.setValue(
						this.plugin.settings.dailyWordCountGoal.toString()
					)
					.onChange(async (value) => {
						const goal = parseInt(value) || 1000;
						this.plugin.settings.dailyWordCountGoal = goal;
						await this.plugin.saveSettings();
					})
			);

		containerEl.createEl("h3", { text: "Status Bar Items" });

		this.plugin.settings.items.forEach((item, index) => {
			this.addItemSetting(containerEl, item, index);
		});

		new Setting(containerEl).addButton((button) =>
			button.setButtonText("Add Item").onClick(() => {
				const newItem: StatusBarItem = {
					id: `item-${Date.now()}`,
					template: "{{currentDate:YYYY-MM-DD HH:mm}}",
					enabled: true,
					style: "default",
					progressCurrent: 0,
					progressGoal: 100,
				};
				this.plugin.settings.items.push(newItem);
				this.plugin.saveSettings();
				this.display();
			})
		);

		this.addTemplateReference(containerEl);
	}

	addItemSetting(
		containerEl: HTMLElement,
		item: StatusBarItem,
		index: number
	) {
		const itemContainer = containerEl.createDiv("status-bar-item-setting");

		// Template input (full width)
		new Setting(itemContainer)
			.setName(`Item ${index + 1}`)
			.addText((text) => {
				text.setPlaceholder("{{currentDate:YYYY-MM-DD HH:mm}}")
					.setValue(item.template)
					.onChange(async (value) => {
						item.template = value;
						await this.plugin.saveSettings();
					});
				// Make input full width
				text.inputEl.style.width = "100%";
				return text;
			});

		// Style and controls row
		const controlsContainer = itemContainer.createDiv();
		controlsContainer.style.display = "flex";
		controlsContainer.style.alignItems = "flex-start";
		controlsContainer.style.flexDirection = "column";
		controlsContainer.style.gap = "12px";
		controlsContainer.style.marginTop = "8px";

		// Style selector
		const styleSetting = new Setting(controlsContainer)
			.setName("Style")
			.addDropdown((dropdown) =>
				dropdown
					.addOption("default", "Default")
					.addOption("highlighted", "Highlighted")
					.addOption("green", "Green")
					.addOption("red", "Red")
					.addOption("blue", "Blue")
					.addOption("orange", "Orange")
					.addOption("purple", "Purple")
					.setValue(item.style || "default")
					.onChange(async (value) => {
						item.style = value;
						await this.plugin.saveSettings();
					})
			);
		styleSetting.settingEl.style.width = "100%";
		styleSetting.settingEl.style.flexGrow = "1";
		styleSetting.settingEl.style.border = "none";
		styleSetting.settingEl.style.padding = "0";

		// Enabled toggle
		const enabledSetting = new Setting(controlsContainer)
			.setName("Enabled")
			.addToggle((toggle) =>
				toggle.setValue(item.enabled).onChange(async (value) => {
					item.enabled = value;
					await this.plugin.saveSettings();
				})
			);
		enabledSetting.settingEl.style.width = "100%";
		enabledSetting.settingEl.style.flexGrow = "1";
		enabledSetting.settingEl.style.border = "none";
		enabledSetting.settingEl.style.padding = "0";

		// Remove button
		const removeSetting = new Setting(controlsContainer).addButton(
			(button) =>
				button.setButtonText("Remove").onClick(async () => {
					this.plugin.settings.items.splice(index, 1);
					await this.plugin.saveSettings();
					this.display();
				})
		);
		removeSetting.settingEl.style.border = "none";
		removeSetting.settingEl.style.padding = "0";
	}

	addTemplateReference(containerEl: HTMLElement) {
		const referenceEl = containerEl.createEl("div", {
			cls: "template-reference",
		});
		referenceEl.createEl("h4", { text: "Template Reference" });

		const templates = [
			"{{currentDate:YYYY-MM-DD}} - Current date",
			"{{currentTime:HH:mm:ss}} - Current time",
			"{{dayOfWeek}} - Current day name",
			"{{monthName}} - Current month name",
			"{{weekNumber}} - Current week number",
			"{{dayOfYear}} - Day of year (1-365)",
			"{{quarter}} - Current quarter (Q1-Q4)",
			"{{countdown:17:00}} - Countdown to 5 PM today",
			"{{timeUntil:2024-12-31}} - Time until specific date",
			"{{sessionTime}} - Time since Obsidian opened",
			"{{words}} - Word count of current note",
			"{{chars}} - Character count of current note",
			"{{noteSize}} - Size of current note in KB",
			"{{backlinks}} - Number of backlinks to current note",
			"{{tags}} - Tags in current note",
			"{{created:YYYY-MM-DD}} - Creation date of current note",
			"{{modified:HH:mm}} - Last modified time of current note",
			"{{filename}} - Current note filename",
			"{{folderNotes}} - Notes in current folder",
			"{{vaultName}} - Name of current vault",
			"{{vaultSize}} - Total notes in vault",
			"",
			"Progress Bars:",
			"{{progress:checklist}} - Auto: Checkbox completion in current note",
			"{{progress:daily-words:2000}} - Auto: Daily word count progress",
			"{{progress:note-words:1000}} - Auto: Current note word count goal",
			"{{progress:frontmatter:goal:current}} - Auto: From note properties",
			"{{progress:manual:100:75}} - Manual: Right-click to update",
		];

		const list = referenceEl.createEl("ul");
		templates.forEach((template) => {
			list.createEl("li", { text: template });
		});
	}
}
