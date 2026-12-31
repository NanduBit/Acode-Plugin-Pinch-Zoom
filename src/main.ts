import plugin from "../plugin.json";
import { PinchToZoomPlugin } from "./plugin";

if (window.acode) {
	const acodePlugin = new PinchToZoomPlugin();

	acode.setPluginInit(
		plugin.id,
		async (_baseUrl, _$page, _options) => {
			await acodePlugin.init();
		},
		{
			list: acodePlugin.settingsList,
			cb: (key, value) => acodePlugin.onSettingsChange(key, value),
		},
	);

	acode.setPluginUnmount(plugin.id, () => {
		acodePlugin.destroy();
	});
}
