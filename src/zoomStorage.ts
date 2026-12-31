import plugin from "../plugin.json";
import { ZOOM_DATA_FILE_NAME, storageDirectory, zoomDataFile } from "./settings";

let zoomByFile: Record<string, number> = {};

export async function loadZoomData(): Promise<void> {
	const fs = acode.require("fs");
	const dataStorage = storageDirectory();

	try {
		if (!(await fs(dataStorage).exists())) {
			await fs(DATA_STORAGE).createDirectory(plugin.id);
		}

		if (!(await fs(zoomDataFile()).exists())) {
			await fs(dataStorage).createFile(ZOOM_DATA_FILE_NAME, "{}");
			zoomByFile = {};
			return;
		}

		const contents = await fs(zoomDataFile()).readFile("utf-8");
		const parsed: unknown = JSON.parse(contents || "{}");

		zoomByFile =
			parsed && typeof parsed === "object" && !Array.isArray(parsed)
				? (parsed as Record<string, number>)
				: {};
	} catch (error) {
		console.error("[PinchToZoom] Error loading zoom data:", error);
		zoomByFile = {};
	}
}

export function getZoomForFile(uri: string): number | undefined {
	const value = zoomByFile[uri];
	return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function setZoomForFile(uri: string, size: number): void {
	zoomByFile[uri] = size;
}

export async function saveZoomData(): Promise<void> {
	const fs = acode.require("fs");

	try {
		await fs(zoomDataFile()).writeFile(JSON.stringify(zoomByFile, null, 2));
	} catch (error) {
		console.error("[PinchToZoom] Error saving zoom data:", error);
	}
}
