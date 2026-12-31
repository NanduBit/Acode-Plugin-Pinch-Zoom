import { DEFAULT_FONT_SIZE, parseFontSizePx } from "./fontSize";
import { applyEditorFontSize } from "./editor";
import { PinchZoomHandler } from "./pinchZoomHandler";
import { RowHighlighter } from "./rowHighlighter";
import { getSettings, saveAppSettings, type PluginOptions } from "./settings";
import { getZoomForFile, loadZoomData } from "./zoomStorage";
import { openZoomLimitsDialog } from "./zoomLimitsDialog";

const EDITOR_READY_EVENT = "init-open-file-list";

let zoomHandler: PinchZoomHandler | null = null;
let highlighterHandler: RowHighlighter | null = null;

function switchFileHandler(file?: Acode.EditorFile | null): void {
	applyFileZoom(file ?? editorManager.activeFile);
}

export function applyFileZoom(file: Acode.EditorFile | null | undefined): void {
	if (!file || !editorManager.editor) return;

	const options = getSettings();
	const editor = editorManager.editor;
	const editorSettings = acode.require("settings");
	const defaultSize = parseFontSizePx(editorSettings.value.fontSize) ?? DEFAULT_FONT_SIZE;

	let size: number;

	switch (options.zoomMode) {
		case "savePerFile": {
			const uri = file.uri;
			size = (uri ? getZoomForFile(uri) : undefined) ?? defaultSize;
			break;
		}

		case "customDefault": {
			size =
				Number.isFinite(options.customDefaultZoom) && options.customDefaultZoom > 0
					? options.customDefaultZoom
					: DEFAULT_FONT_SIZE;
			break;
		}

		case "sharedZoom":
		default: {
			size = defaultSize;
			break;
		}
	}

	applyEditorFontSize(editor, size);
}

async function initializeEditor(): Promise<{
	zoomHandler: PinchZoomHandler;
	highlighterHandler: RowHighlighter;
} | null> {
	await loadZoomData();

	if (!editorManager.editor) {
		editorManager.on(EDITOR_READY_EVENT, initializeEditor);
		return null;
	}

	editorManager.off(EDITOR_READY_EVENT, initializeEditor);

	const editor = editorManager.editor;
	highlighterHandler = new RowHighlighter(editor);

	const highlightCallback = highlighterHandler.isActive
		? () => highlighterHandler?.pinCurrentRow()
		: undefined;

	zoomHandler = new PinchZoomHandler(editor, highlightCallback);

	applyFileZoom(editorManager.activeFile);

	editorManager.on("switch-file", switchFileHandler);

	return {
		zoomHandler,
		highlighterHandler,
	};
}

export class PinchToZoomPlugin {
	private options: PluginOptions;
	private isInitialized = false;

	constructor() {
		this.options = getSettings();
	}

	async init(): Promise<void> {
		this.options = getSettings();

		if (!this.options.pluginEnabled || this.isInitialized) {
			return;
		}

		const result = await initializeEditor();

		if (result) {
			this.isInitialized = true;
		}
	}

	destroy(): void {
		editorManager.off(EDITOR_READY_EVENT, initializeEditor);
		editorManager.off("switch-file", switchFileHandler);

		if (zoomHandler) {
			zoomHandler.destroy();
			zoomHandler = null;
		}

		if (highlighterHandler) {
			highlighterHandler.destroy();
			highlighterHandler = null;
		}

		this.isInitialized = false;
	}

	get settingsList(): Acode.PluginSetting[] {
		const options = getSettings();

		return [
			{
				key: "pluginEnabled",
				text: "Enable Pinch-to-Zoom",
				checkbox: options.pluginEnabled,
				info: "Enable or disable the pinch-to-zoom functionality.",
			},
			{
				key: "zoomMode",
				text: "Zoom Behavior",
				value: options.zoomMode,
				select: [
					["sharedZoom", "Use Shared Zoom (Updates App Default)"],
					["savePerFile", "Save Zoom Per File (Recommended)"],
					["customDefault", "Always Reset to Custom Zoom"],
				],
				info: "Choose how zoom levels are handled.",
			},
			{
				key: "customDefaultZoom",
				text: "Custom Default Zoom",
				value: options.customDefaultZoom,
				prompt: "Enter Custom Zoom Value",
				promptType: "number",
				info: 'Set the zoom level to use when "Always Reset to Custom Zoom" is selected.',
			},
			{
				key: "openZoomLimits",
				text: "Configure Font Size Limits",
				info: `Current: Min ${options.minZoom}px / Max ${options.maxZoom}px`,
			},
			{
				key: "maxHighlightRows",
				text: "Maximum Highlight Rows",
				value: options.maxHighlightRows,
				prompt: "Enter the maximum number of highlight rows (0-4):",
				promptType: "number",
				info: "Set the maximum number of highlighted rows (0 = no highlights, 1-4 = limit highlights to these rows).",
			},
		];
	}

	onSettingsChange(key: string, value: unknown): void {
		const options = getSettings();

		if (key === "openZoomLimits") {
			openZoomLimitsDialog();
			return;
		}

		switch (key) {
			case "pluginEnabled":
				options.pluginEnabled = value === true;
				break;
			case "zoomMode":
				if (
					value === "sharedZoom" ||
					value === "savePerFile" ||
					value === "customDefault"
				) {
					options.zoomMode = value;
				}
				break;
			case "customDefaultZoom": {
				const parsed = parseFloat(String(value));
				options.customDefaultZoom =
					Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_FONT_SIZE;
				break;
			}
			case "maxHighlightRows":
				options.maxHighlightRows = Math.min(
					4,
					Math.max(0, parseInt(String(value), 10) || 0),
				);
				break;
			default:
				break;
		}

		saveAppSettings();

		if (key === "pluginEnabled") {
			if (options.pluginEnabled) {
				void this.init();
			} else {
				this.destroy();

				const editor = editorManager.editor;

				if (editor) {
					applyEditorFontSize(editor, DEFAULT_FONT_SIZE, { force: true });
				}
			}

			return;
		}

		if (this.isInitialized) {
			highlighterHandler?.updateRowHighlightStyles();
			applyFileZoom(editorManager.activeFile);
		}
	}
}
