import { MAX_FONT_ZOOM, MIN_FONT_ZOOM } from "./fontSize";
import { getSettings, saveAppSettings } from "./settings";

export function openZoomLimitsDialog(): void {
	const options = getSettings();
	let minimum = options.minZoom;
	let maximum = options.maxZoom;

	const overlay = document.createElement("div");
	overlay.style.cssText = `
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background: rgba(0, 0, 0, 0.5);
		z-index: 9998;
		display: flex;
		justify-content: center;
		align-items: center;
	`;

	const dialog = document.createElement("div");
	dialog.style.cssText = `
		background-color: var(--primary-color);
		color: var(--primary-text-color);
		width: 80%;
		max-width: 350px;
		padding: 20px;
		border-radius: 8px;
		box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
		border: 1px solid var(--border-color);
		z-index: 9999;
		display: flex;
		flex-direction: column;
		gap: 15px;
	`;

	const heading = document.createElement("h3");
	heading.textContent = "Set Zoom Limits";
	heading.style.cssText =
		"margin: 0 0 10px 0; color: var(--primary-text-color);";

	const error = document.createElement("small");
	error.style.cssText = `
		color: red;
		font-style: italic;
		font-size: 12px;
		display: none;
		margin-top: -5px;
	`;

	const actions = document.createElement("div");
	actions.style.cssText =
		"display: flex; justify-content: flex-end; gap: 10px; margin-top: 10px;";

	const cancel = document.createElement("button");
	cancel.textContent = "Cancel";
	cancel.style.cssText = `
		background: transparent;
		border: none;
		color: var(--primary-text-color);
		padding: 8px 16px;
		font-weight: bold;
	`;

	const save = document.createElement("button");
	save.textContent = "Save";
	save.style.cssText = `
		color: white;
		background-color: var(--primary-color);
		border: none;
		padding: 8px 20px;
		border-radius: 4px;
		font-weight: bold;
	`;

	const makeNumberField = (
		labelText: string,
		initialValue: number,
		onChange: (value: string) => void,
	): HTMLDivElement => {
		const wrapper = document.createElement("div");
		wrapper.style.cssText = "display: flex; flex-direction: column; gap: 5px;";

		const label = document.createElement("label");
		label.textContent = labelText;
		label.style.cssText = "font-size: 14px; opacity: 0.8;";

		const input = document.createElement("input");
		input.type = "number";
		input.min = String(MIN_FONT_ZOOM);
		input.max = String(MAX_FONT_ZOOM);
		input.step = "0.01";
		input.value = String(initialValue);
		input.style.cssText = `
			background: transparent;
			color: var(--primary-text-color);
			border: none;
			border-bottom: 1px solid var(--border-color);
			padding: 8px 0;
			outline: none;
			font-size: 16px;
		`;

		input.onfocus = () => {
			input.style.borderBottomColor = "var(--primary-color)";
		};

		input.onblur = () => {
			input.style.borderBottomColor = "var(--border-color)";
		};

		input.oninput = () => onChange(input.value);

		wrapper.appendChild(label);
		wrapper.appendChild(input);
		return wrapper;
	};

	const validate = (): void => {
		let message = "";

		if (!Number.isFinite(minimum) || !Number.isFinite(maximum)) {
			message = "Please enter a valid number";
		} else if (minimum < MIN_FONT_ZOOM) {
			message = `Minimum limit cannot be less than ${MIN_FONT_ZOOM}px`;
		} else if (maximum > MAX_FONT_ZOOM) {
			message = `Maximum limit cannot be greater than ${MAX_FONT_ZOOM}px`;
		} else if (minimum >= maximum) {
			message = "Maximum size must be greater than minimum size";
		}

		if (message) {
			error.textContent = message;
			error.style.display = "block";
			save.style.opacity = "0.5";
			save.disabled = true;
		} else {
			error.style.display = "none";
			save.style.opacity = "1";
			save.disabled = false;
		}
	};

	dialog.appendChild(heading);
	dialog.appendChild(
		makeNumberField("Minimum Size (px)", minimum, (value) => {
			minimum = parseFloat(value);
			validate();
		}),
	);
	dialog.appendChild(
		makeNumberField("Maximum Size (px)", maximum, (value) => {
			maximum = parseFloat(value);
			validate();
		}),
	);
	dialog.appendChild(error);

	actions.appendChild(cancel);
	actions.appendChild(save);
	dialog.appendChild(actions);
	overlay.appendChild(dialog);
	document.body.appendChild(overlay);

	const close = (): void => {
		if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
	};

	cancel.onclick = close;

	save.onclick = () => {
		options.minZoom = minimum;
		options.maxZoom = maximum;
		saveAppSettings();
		close();
		toast("Zoom limits updated", 3000);
	};

	overlay.onclick = (event) => {
		if (event.target === overlay) close();
	};
}
