/** Smallest accepted font size, in pixels. */
export const MIN_FONT_ZOOM = 0.01;

/** Largest accepted font size, in pixels. */
export const MAX_FONT_ZOOM = 50;

/** Fallback used when the stored setting is not a usable number. */
export const DEFAULT_FONT_SIZE = 12;

/**
 * Formats a font size as a px string without losing sub-pixel precision.
 * Two decimals are enough to represent the minimum supported zoom (0.01px).
 */
export function formatPx(size: number): string {
	return `${Number(size.toFixed(2))}px`;
}

/** Parses a stored font-size value like "12.0px" or "0.01px". */
export function parseFontSizePx(value: unknown): number | undefined {
	if (typeof value !== "string" && typeof value !== "number") return undefined;

	const parsed = parseFloat(String(value).replace("px", ""));
	return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

/** Clamps a stored zoom limit to something usable. */
export function clampZoomLimit(value: unknown, fallback: number): number {
	const parsed =
		typeof value === "number" ? value : parseFloat(String(value ?? ""));

	if (!Number.isFinite(parsed) || parsed <= 0) return fallback;

	return Math.min(MAX_FONT_ZOOM, Math.max(MIN_FONT_ZOOM, parsed));
}
