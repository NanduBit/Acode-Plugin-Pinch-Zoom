import { isAceEditor, type EditorInstance } from "./editor";
import { getSettings } from "./settings";

const HIGHLIGHT_STYLE_ID = "pinch-to-zoom-highlight-style";
const MAX_HIGHLIGHT_ROWS = 4;

export class RowHighlighter {
	private readonly editor: EditorInstance;
	private readonly session: Ace.EditSession | null;
	private readonly isAce: boolean;

	/** True when Ace gutter decorations are supported. */
	public readonly isActive: boolean;

	private pinnedRows: number[] = [];
	/** Rows we have decorated in this session; used to remove decorations. */
	private decoratedRows: number[] = [];

	constructor(editor: EditorInstance) {
		this.editor = editor;
		this.isAce = isAceEditor(editor);
		this.session = this.isAce
			? (this.editor as Ace.Editor).getSession()
			: null;
		this.isActive = this.isAce && this.session !== null;

		if (this.isActive) this.injectHighlightStyles();
	}

	pinCurrentRow(): void {
		if (!this.isActive || !this.session) return;

		const maximumRows = getSettings().maxHighlightRows;

		if (maximumRows <= 0) {
			this.pinnedRows = [];
			this.clearAllHighlights();
			return;
		}

		const row = this.editor.getCursorPosition().row;
		const existingIndex = this.pinnedRows.indexOf(row);

		if (existingIndex !== -1) {
			this.pinnedRows.splice(existingIndex, 1);
		}

		this.pinnedRows.unshift(row);

		if (this.pinnedRows.length > maximumRows) {
			this.pinnedRows = this.pinnedRows.slice(0, maximumRows);
		}

		this.updateRowHighlightStyles();
	}

	updateRowHighlightStyles(): void {
		if (!this.isActive || !this.session) return;

		const maximumRows = getSettings().maxHighlightRows;

		this.clearAllHighlights();

		this.pinnedRows = this.pinnedRows.slice(0, maximumRows);

		this.decoratedRows = [];
		this.pinnedRows.forEach((row, index) => {
			this.session?.addGutterDecoration(
				row,
				`highlighted-row-${index + 1}`,
			);
			this.decoratedRows.push(row);
		});
	}

	clearAllHighlights(): void {
		if (!this.session) return;

		for (const row of this.decoratedRows) {
			for (let index = 1; index <= MAX_HIGHLIGHT_ROWS; index++) {
				this.session.removeGutterDecoration(
					row,
					`highlighted-row-${index}`,
				);
			}
		}

		this.decoratedRows = [];
	}

	private injectHighlightStyles(): void {
		if (document.getElementById(HIGHLIGHT_STYLE_ID)) return;

		const style = document.createElement("style");
		style.id = HIGHLIGHT_STYLE_ID;
		style.textContent = `
			.ace_gutter-cell.highlighted-row-1 {
				background-color: rgb(250, 31, 31) !important;
			}
			.ace_gutter-cell.highlighted-row-2 {
				background-color: rgb(0, 49, 139) !important;
			}
			.ace_gutter-cell.highlighted-row-3 {
				background-color: rgb(3, 72, 216) !important;
			}
			.ace_gutter-cell.highlighted-row-4 {
				background-color: rgb(100, 153, 252) !important;
			}
		`;

		document.head.appendChild(style);
	}

	destroy(): void {
		this.clearAllHighlights();

		const style = document.getElementById(HIGHLIGHT_STYLE_ID);
		if (style) style.remove();

		this.pinnedRows = [];
	}
}
