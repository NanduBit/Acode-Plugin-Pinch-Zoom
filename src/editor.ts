import { MAX_FONT_ZOOM, MIN_FONT_ZOOM, formatPx } from "./fontSize";
import { saveAppSettings } from "./settings";

export type EditorInstance = Ace.Editor & Acode.EditorLike;

/**
 * Modern Acode builds ship CodeMirror 6, whose EditorView exposes `dispatch`.
 * The legacy Ace editor does not, so this is the reliable way to tell them
 * apart at runtime.
 */
export function isAceEditor(editor: EditorInstance): boolean {
	return typeof editor.dispatch !== "function";
}

/**
 * Android's WebView refuses to paint text below its minimum font size
 * (8 by default), no matter what CSS `font-size` says, and Acode does not
 * override that setting. To render text below 8px we therefore scale the
 * whole editor element with CSS `zoom` instead of relying on `font-size`
 * alone. `zoom` affects layout and hit-testing, so the editor keeps
 * filling the (inversely enlarged) container.
 *
 * The zoom scale is always `size / WEBVIEW_MIN_FONT_SIZE` for sub-floor
 * sizes, which means it can be re-derived from the stored font size at
 * any time without extra state.
 */
export const WEBVIEW_MIN_FONT_SIZE = 8;

/** The element that contains both gutter and content, scaled for sub-8px zooms. */
export function getEditorRoot(editor: EditorInstance): HTMLElement | null {
	if (isAceEditor(editor)) {
		const aceEditor = editor as Ace.Editor;
		return (
			aceEditor.container ??
			(aceEditor.renderer ? aceEditor.renderer.scroller : null)
		);
	}

	const cmEditor = editor as unknown as { scrollDOM?: HTMLElement };
	return (
		(cmEditor.scrollDOM?.closest(".cm-editor") as HTMLElement | null) ??
		cmEditor.scrollDOM ??
		null
	);
}

function applyZoom(root: HTMLElement, scale: number): void {
	if (scale >= 1) {
		root.style.zoom = "";
		root.style.width = "";
		root.style.height = "";
		return;
	}

	// Inverse compensation: the element occupies 1/scale times the space,
	// so after scaling down it fills the pane exactly as before.
	root.style.zoom = String(scale);
	root.style.width = `${100 / scale}%`;
	root.style.height = `${100 / scale}%`;
}

export function clearEditorZoom(editor: EditorInstance): void {
	const root = getEditorRoot(editor);
	if (root) applyZoom(root, 1);
}

/**
 * Applies a font size to the editor, emulating sizes below the WebView
 * minimum with CSS zoom. Returns false when the editor already had the
 * desired state, so callers can avoid redundant settings writes.
 */
export function applyEditorFontSize(
	editor: EditorInstance,
	size: number,
	options?: { force?: boolean },
): boolean {
	const clamped = Math.min(MAX_FONT_ZOOM, Math.max(MIN_FONT_ZOOM, size));

	if (!Number.isFinite(clamped)) return false;

	const editorSettings = acode.require("settings");
	const formattedSize = formatPx(clamped);
	const scale = clamped < WEBVIEW_MIN_FONT_SIZE ? clamped / WEBVIEW_MIN_FONT_SIZE : 1;
	const root = getEditorRoot(editor);
	const desiredZoom = scale >= 1 ? "" : String(scale);
	const currentZoom = root?.style.zoom ?? "";

	const unchanged =
		!options?.force &&
		editorSettings.value.fontSize === formattedSize &&
		currentZoom === desiredZoom;

	if (unchanged) return false;

	editorSettings.value.fontSize = formattedSize;

	if (root) applyZoom(root, scale);

	if (isAceEditor(editor) && typeof editor.setFontSize === "function") {
		editor.setFontSize(clamped);
	}

	saveAppSettings();
	return true;
}
