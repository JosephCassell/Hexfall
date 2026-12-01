# Hexfall

A tactical hex roguelike. Draft a party of three, deploy them with care, and fight through fifteen chambers to the Void Lich.

## Play

Download the latest build from the [Releases page](https://github.com/JosephCassell/Hexfall/releases/latest):

| Platform | File | Notes |
| --- | --- | --- |
| Windows | `Hexfall-<version>-setup.exe` | Installer. Windows SmartScreen may warn about an unrecognized app: click **More info → Run anyway**. |
| Windows | `Hexfall-<version>-portable.exe` | No install; just run it. |
| Linux | `Hexfall-<version>-linux-x86_64.AppImage` | `chmod +x Hexfall-*.AppImage` then run it. |

**F11** (or **Alt+Enter**) toggles fullscreen. Your run is saved automatically.

## Run from source

Requires Node.js 22+.

```bash
npm install
npm run electron:dev   # desktop window with hot reload
npm run dev            # or play in the browser at http://localhost:5180
```

The Dev Room sandbox is only available in these dev modes.

## Making a release

1. Bump the version and tag it: `npm version 0.2.0` (creates the `v0.2.0` tag).
2. `git push --follow-tags`
3. GitHub Actions builds the Windows and Linux downloads and attaches them to a **draft** release. Open the Releases page, add notes, and click **Publish**.

To build locally instead: `npm run dist:linux` (outputs to `release/`). Windows builds are made by the GitHub workflow.
