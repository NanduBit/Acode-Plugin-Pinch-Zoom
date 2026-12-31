import {
	applyEditorFontSize,
	clearEditorZoom,
	isAceEditor,
	type EditorInstance,
} from "./editor";
import {
	DEFAULT_FONT_SIZE,
	clampZoomLimit,
	parseFontSizePx,
} from "./fontSize";
import { getSettings } from "./settings";
import { saveZoomData, setZoomForFile } from "./zoomStorage";

const zoomLabel = (size: number): string =>
	size < 1 ? `${size.toFixed(2)}px` : `${size.toFixed(1)}px`;

export class PinchZoomHandler {
	private readonly editor: EditorInstance;
	private readonly onPinchStart?: () => void;
	private readonly isAce: boolean;
	private readonly scroller: HTMLElement | null;

	private minFontSize = 8;
	private maxFontSize = 50;
	private initialDistance = 0;
	private initialScale = 0;
	private currentScale = 0;
	private initialScrollRatio = 0;
	private zoomBubble: HTMLDivElement | null = null;

	constructor(editor: EditorInstance, onPinchStart?: () => void) {
		this.editor = editor;
		this.onPinchStart = onPinchStart;
		this.isAce = isAceEditor(editor);

		if (this.isAce) {
			this.scroller = this.editor.renderer ? this.editor.renderer.scroller : null;
		} else {
			const cmEditor = editor as unknown as {
				scrollDOM?: HTMLElement;
				dom?: HTMLElement;
				contentDOM?: HTMLElement;
			};
			this.scroller =
				cmEditor.scrollDOM ??
				(cmEditor.dom?.querySelector(".cm-scroller") as HTMLElement | null) ??
				cmEditor.contentDOM?.parentElement ??
				cmEditor.dom ??
				null;
		}

		if (this.scroller) {
			this.initListeners();
		} else {
			console.warn("[PinchToZoom] Could not locate editor scroller element.");
		}
	}

	private initListeners(): void {
		if (!this.scroller) return;

		this.scroller.addEventListener("touchstart", this.startZoom, {
			passive: false,
		});
		this.scroller.addEventListener("touchmove", this.zoom, {
			passive: false,
		});
		this.scroller.addEventListener("touchend", this.hideZoomBubble);
	}

	private destroyListeners(): void {
		if (!this.scroller) return;

		this.scroller.removeEventListener("touchstart", this.startZoom);
		this.scroller.removeEventListener("touchmove", this.zoom);
		this.scroller.removeEventListener("touchend", this.hideZoomBubble);
	}

	private getDistance(firstTouch: Touch, secondTouch: Touch): number {
		const x = firstTouch.clientX - secondTouch.clientX;
		const y = firstTouch.clientY - secondTouch.clientY;
		return Math.hypot(x, y);
	}

	private closeKeyboard(): void {
		const activeElement = document.activeElement;

		if (
			activeElement instanceof HTMLInputElement ||
			activeElement instanceof HTMLTextAreaElement
		) {
			activeElement.blur();
		}
	}

	private getCurrentFontSize(): number {
		return (
			parseFontSizePx(acode.require("settings").value.fontSize) ??
			DEFAULT_FONT_SIZE
		);
	}

	private setFontSize(size: number): void {
		applyEditorFontSize(this.editor, size);
	}

	private getScrollRatio(): number {
		if (this.isAce && this.editor.session) {
			const session = this.editor.session;
			const totalHeight =
				session.getScreenLength() * this.editor.renderer.lineHeight;

			return totalHeight > 0 ? session.getScrollTop() / totalHeight : 0;
		}

		if (this.scroller) {
			const height = this.scroller.scrollHeight;
			return height > 0 ? this.scroller.scrollTop / height : 0;
		}

		return 0;
	}

	private updateScrollPosition(): void {
		if (this.isAce && this.editor.session) {
			const session = this.editor.session;
			const totalHeight =
				session.getScreenLength() * this.editor.renderer.lineHeight;

			session.setScrollTop(this.initialScrollRatio * totalHeight);
			return;
		}

		if (this.scroller) {
			this.scroller.scrollTop = this.initialScrollRatio * this.scroller.scrollHeight;
		}
	}

	private startZoom = (event: TouchEvent): void => {
		if (event.touches.length !== 2) return;

		event.preventDefault();
		this.closeKeyboard();

		this.initialDistance = this.getDistance(
			event.touches[0],
			event.touches[1],
		);
		this.initialScale = this.getCurrentFontSize();
		this.currentScale = this.initialScale;

		const options = getSettings();
		this.minFontSize = clampZoomLimit(options.minZoom, 8);
		this.maxFontSize = clampZoomLimit(options.maxZoom, 50);
		// Stored settings may be inconsistent (e.g. hand-edited); keep min <= max.
		if (this.minFontSize > this.maxFontSize) {
			this.maxFontSize = this.minFontSize;
		}
		this.initialScrollRatio = this.getScrollRatio();

		this.showZoomBubble(zoomLabel(this.currentScale));

		if (typeof this.onPinchStart === "function") {
			this.onPinchStart();
		}
	};

	private zoom = (event: TouchEvent): void => {
		if (event.touches.length !== 2) return;

		event.preventDefault();

		const distance = this.getDistance(event.touches[0], event.touches[1]);

		if (!this.initialDistance) return;

		const scale = this.initialScale * (distance / this.initialDistance);

		this.currentScale = Math.max(
			this.minFontSize,
			Math.min(this.maxFontSize, scale),
		);

		this.setFontSize(this.currentScale);
		this.updateScrollPosition();
		this.updateZoomBubble(zoomLabel(this.currentScale));
	};

	private updateZoomBubble(text: string): void {
		if (this.zoomBubble) this.zoomBubble.textContent = text;
	}

	private showZoomBubble(text: string): void {
		if (!this.zoomBubble) {
			this.zoomBubble = document.createElement("div");
			this.zoomBubble.style.cssText = `
				position: fixed;
				top: 50%;
				left: 50%;
				transform: translate(-50%, -50%);
				background-color: rgba(0, 0, 0, 0.7);
				color: white;
				padding: 8px 12px;
				border-radius: 8px;
				font-size: 16px;
				z-index: 100;
				pointer-events: none;
			`;
			document.body.appendChild(this.zoomBubble);
		}

		this.zoomBubble.textContent = text;
		this.zoomBubble.style.display = "block";
	}

	private hideZoomBubble = (): void => {
		if (this.zoomBubble) {
			this.zoomBubble.style.display = "none";
		}

		const options = getSettings();
		const activeFile = editorManager.activeFile;

		if (
			!activeFile ||
			this.currentScale === this.initialScale ||
			this.currentScale <= 0
		) {
			return;
		}

		if (options.zoomMode === "savePerFile") {
			const fileUri = activeFile.uri;

			if (fileUri) {
				setZoomForFile(fileUri, this.currentScale);
				void saveZoomData();
			}
		}
	};

	destroy(): void {
		this.destroyListeners();
		clearEditorZoom(this.editor);

		if (this.zoomBubble) {
			if (this.zoomBubble.parentNode) {
				this.zoomBubble.parentNode.removeChild(this.zoomBubble);
			}
			this.zoomBubble = null;
		}
	}
}
