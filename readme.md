> [!IMPORTANT]
> THIS PLUGIN IS MADE FOR USERS WHO WANT TO SCALE DOWN BELOW 8 PIXEL. IDK WHY I AM TYPING IN CAPS LOL HAHAHAHA

<div align="center">

<img src="https://raw.githubusercontent.com/NanduBit/Acode-Plugin-Pinch-Zoom/main/icon.png" alt="Pinch 2 Zoom" width="100">

# Pinch 2 Zoom for Acode

[![Version](https://img.shields.io/github/v/release/NanduBit/Acode-Plugin-Pinch-Zoom)](https://github.com/NanduBit/Acode-Plugin-Pinch-Zoom/releases)
[![License](https://img.shields.io/github/license/NanduBit/Acode-Plugin-Pinch-Zoom)](LICENSE)
[![Built with Acode](https://img.shields.io/badge/Built_with-Acode-orange?style=flat)](https://acode.app)

**Two-finger pinch to zoom the Acode editor — with font-size limits, per-file zoom memory and sub-8px zoom for Android's tiny-text refusal.**

[Features](#features) &bull; [Requirements](#requirements) &bull; [Installation](#installation) &bull; [Settings](#settings) &bull; [Row Highlighting](#row-highlighting) &bull; [Troubleshooting](#troubleshooting) &bull; [Contributing](#contributing)

<img src="https://count.getloli.com/@git-acode-pinchzoom-nandubit?theme=moebooru&padding=5&offset=0&align=top&scale=1&pixelated=1&darkmode=auto" alt="View Counter" width="100">

</div>

> [!IMPORTANT]
> Android's WebView will not paint fonts below its minimum font size (8px by default). Acode does not override that, so **Pinch 2 Zoom emulates sizes below 8px by scaling the editor with CSS `zoom`** instead of `font-size`. Text is technically unreadable at a few pixels — that is the point — but expect the whole editor to shrink proportionally, including the gutter.

> [!TIP]
> Keep **Save Zoom Per File** on: each file remembers its own zoom level, and it is reapplied automatically when you switch back to the file.

## Features

- **Two-finger pinch-to-zoom** on the editor scroller
- **Sub-8px zoom** by scaling the editor (`.cm-editor`) with CSS `zoom`, working around the WebView minimum font size
- **Per-file zoom persistence** in `zoom_data.json` (saved automatically when a pinch ends)
- **Shared zoom** and **custom default zoom** modes
- **Configurable font-size limits** — from **0.01px** up to **50px**
- **Ace (legacy) and CodeMirror 6** editor support
- **Optional gutter row highlighting** for Ace, marking recent pinch positions

## Requirements

- Acode app version code 290 or newer (`minVersionCode` in `plugin.json`)
- Node.js and npm, only if you build the plugin yourself
- No other dependencies — everything runs inside Acode

## Installation

1. Get `plugin.zip`, or build it:

   ```sh
   git clone https://github.com/NanduBit/Acode-Plugin-Pinch-Zoom.git
   cd Acode-Plugin-Pinch-Zoom
   npm install
   npm run build
   ```

2. Open **Settings** in Acode
3. Select **Plugins**
4. Tap **+** and choose **Local**
5. Select the `plugin.zip` file
6. Restart Acode

## Usage

1. Open a file in the Acode editor.
2. Pinch with two fingers on the editor to zoom in or out.
3. The current font size shows in the zoom bubble while pinching.
4. Your zoom is saved when you lift your fingers (in the default **Save Zoom Per File** mode) and restored automatically when you reopen the file.

## Settings

All settings are under the **Pinch 2 Zoom** plugin in Acode's plugin settings.

| Setting | Key | Options | Default | Description |
| --- | --- | --- | --- | --- |
| Enable Pinch-to-Zoom | `pluginEnabled` | On, Off | On | Turn the pinch-to-zoom functionality on or off |
| Zoom Behavior | `zoomMode` | `sharedZoom`, `savePerFile`, `customDefault` | `savePerFile` | How zoom levels are handled |
| Custom Default Zoom | `customDefaultZoom` | Number (px) | `12` | Font size applied when "Custom Default Zoom" is selected |
| Configure Font Size Limits | `openZoomLimits` | — | `8px / 50px` | Opens a dialog to set the min (down to 0.01px) and max pinch limits |
| Maximum Highlight Rows | `maxHighlightRows` | `0` – `4` | `0` | Ace-only gutter highlighting; `0` disables it |

**Zoom Behavior** modes:

| Mode | Behavior |
| --- | --- |
| `sharedZoom` | Uses the app's shared editor font-size setting; every file zooms together |
| `savePerFile` | Stores zoom values by file URI and reapplies them per file (recommended) |
| `customDefault` | Resets the font size to the configured custom default when switching files |

## Row Highlighting

When you start a pinch, the plugin **pins the cursor row at that moment** and paints it in the Ace **gutter** (where the line numbers are). Pins are kept in recency order and colored by position:

| Class | Color | Recency |
| --- | --- | --- |
| `highlighted-row-1` | Red | Most recent pinch |
| `highlighted-row-2` | Dark blue | 2nd most recent |
| `highlighted-row-3` | Blue | 3rd most recent |
| `highlighted-row-4` | Light blue | 4th most recent |

**Maximum Highlight Rows** caps how many pins are kept and painted (`0` clears everything). This is only useful on the **legacy Ace editor** — current Acode builds use CodeMirror 6, where gutter decorations are unsupported and the setting is a **no-op**.

## Troubleshooting

| Problem | Try this |
| --- | --- |
| Pinch does nothing | Make sure the plugin is enabled in plugin settings |
| Two fingers aren't detected | Pinch directly on the editor scroller, not on the tab bar or sidebar |
| Text won't shrink below a certain size | Set **Configure Font Size Limits** to a lower minimum — below 8px the plugin scales the whole editor, which is intentional |
| Zoom resets when switching files | You are on **Custom Default Zoom**; switch to **Save Zoom Per File** to remember zoom per file |
| Highlighted rows never appear | They only work in the legacy Ace editor; current Acode uses CodeMirror 6 |
| Font size in settings looks tiny but editor doesn't shrink | Below 8px the plugin scales the editor with CSS `zoom` instead of `font-size`, so the settings value may differ from the visible scale |

## Development

```sh
npm run dev         # watch and serve plugin.zip on port 3000
npm run build       # typecheck, bundle and write plugin.zip
npm run typecheck   # type-check only
```

The plugin source is TypeScript, bundled with esbuild. Layout:

```text
src/
├── main.ts               # entry point, plugin registration
├── plugin.ts             # plugin lifecycle, settings list, zoom application
├── editor.ts             # editor detection + CSS zoom emulation (<8px)
├── settings.ts           # plugin settings (persisted in app settings)
├── fontSize.ts           # font-size parse/format/clamp helpers
├── zoomStorage.ts        # per-file zoom persistence (zoom_data.json)
├── pinchZoomHandler.ts   # touch handling, zoom bubble
├── rowHighlighter.ts     # Ace gutter row highlighting
└── zoomLimitsDialog.ts   # "Set Zoom Limits" dialog
```

## Changelog

See [changelogs.md](changelogs.md) for the full release history.

## Contributing

Pull requests are welcome!

```sh
npm run dev         # watch and serve plugin.zip on port 3000
npm run typecheck   # type-check only
```

Fork the repo, make your changes and open a PR.

## Credits

- Author: [@NanduBit](https://github.com/NanduBit)
- Contributor: dev sourav (original plugin author)

## License

This project is licensed under the MIT License. See the [`LICENSE`](LICENSE) file.

## Support

- **Issues:** [GitHub Issues](https://github.com/NanduBit/Acode-Plugin-Pinch-Zoom/issues)
- Maintained by [@NanduBit](https://github.com/NanduBit)

---

<div align="center">

*Happy coding &#10024;*

</div>
