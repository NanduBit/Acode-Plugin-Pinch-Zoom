# Changelogs

## 2.4.2

- Restyled the readme to match the MCP Bridge plugin layout: centered header,
  badges, alert callouts, settings/tables, troubleshooting and dev sections.

## 2.4.1

- Updated plugin author/contributor metadata: NanduBit is the author,
  dev sourav (original plugin author) is now a contributor.

## 2.4.0

- Zooming out below 8px now actually shrinks the editor. Android's WebView
  will not paint fonts below its minimum font size (8px by default) and Acode
  does not override it, so sizes below 8px are now emulated by scaling the
  editor element with CSS `zoom` (with inverse width/height compensation).
- The editor zoom is derived from the configured font size, so file switching,
  per-file persistence and plugin disable/enable all keep it consistent.
- Disabling the plugin restores the app default font size (12px) and clears
  the emulation zoom.

## 2.3.0

- Zoom limits can now be set below 8px, down to 0.01px.
- Font sizes are stored with up to two decimals (previously `toFixed(1)`,
  which rounded sub-pixel values away).
- Custom default zoom accepts decimal values.
- Zoom limits dialog uses a `0.01` step and decimal validation.
- Invalid stored zoom limits fall back to 8px/50px instead of breaking pinch.

## 2.2.2

- Reorganized the plugin into the official Acode TypeScript template.
- Plugin source now lives in `src/` and is bundled with esbuild.
- `plugin.zip` is produced by `npm run build`.
