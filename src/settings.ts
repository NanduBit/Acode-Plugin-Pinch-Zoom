import plugin from "../plugin.json";

export type ZoomMode = "sharedZoom" | "savePerFile" | "customDefault";

export interface PluginOptions {
	pluginEnabled: boolean;
	maxHighlightRows: number;
	zoomMode: ZoomMode;
	customDefaultZoom: number;
	minZoom: number;
	maxZoom: number;
}

export const PLUGIN_DEFAULTS: PluginOptions = {
	pluginEnabled: true,
	maxHighlightRows: 0,
	zoomMode: "savePerFile",
	customDefaultZoom: 12,
	minZoom: 8,
	maxZoom: 50,
};

export const ZOOM_DATA_FILE_NAME = "zoom_data.json";

const appSettings = () => acode.require("settings");

// Acode's runtime signature is
// `update(value?: boolean | Partial<ISettings>, showToast?: boolean, saveFile?: boolean)`.
// Passing `{}` applies no keys, so this is equivalent to `settings.update(false)`:
// keys mutated directly on `value` are still diffed and announced, exactly as
// documented by the app, and settings.json is persisted.
export function saveAppSettings(): void {
	void appSettings().update({}, false, true);
}

function pluginSettingsStore(): Record<string, unknown> {
	return appSettings().value as unknown as Record<string, unknown>;
}

/**
 * Returns the plugin's settings object. It is a live reference into
 * `settings.value[plugin.id]`, so mutating it and calling {@link saveAppSettings}
 * persists the change.
 */
export function getSettings(): PluginOptions {
	const store = pluginSettingsStore();
	let current = store[plugin.id];

	if (!current || typeof current !== "object" || Array.isArray(current)) {
		current = { ...PLUGIN_DEFAULTS };
		store[plugin.id] = current;
		saveAppSettings();
		return current as PluginOptions;
	}

	const options = current as Record<string, unknown>;
	let changed = false;

	for (const key of Object.keys(PLUGIN_DEFAULTS) as (keyof PluginOptions)[]) {
		if (!(key in options)) {
			options[key] = PLUGIN_DEFAULTS[key];
			changed = true;
		}
	}

	for (const key of Object.keys(options)) {
		if (!(key in PLUGIN_DEFAULTS)) {
			delete options[key];
			changed = true;
		}
	}

	if (changed) saveAppSettings();

	return options as unknown as PluginOptions;
}

export function storageDirectory(): string {
	return acode.require("url").join(DATA_STORAGE, plugin.id);
}

export function zoomDataFile(): string {
	return acode.require("url").join(storageDirectory(), ZOOM_DATA_FILE_NAME);
}
