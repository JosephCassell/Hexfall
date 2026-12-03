# Hexfall

A tactical hex roguelike. Draft a party of three, deploy them with care, and fight through thirty chambers across three Acts into the Void Abyss.

## Play

Download the latest build from the [Releases page](https://github.com/JosephCassell/Hexfall/releases):

| Platform | File | Notes |
| --- | --- | --- |
| Windows | `Hexfall-<version>-setup.exe` | Installer, **updates itself**. Windows SmartScreen may warn about an unrecognized app: click **More info → Run anyway**. |
| Windows | `Hexfall-<version>-portable.exe` | No install; just run it. Does **not** auto-update: download new versions by hand. |
| Linux | `Hexfall-<version>-linux-x86_64.AppImage` | `chmod +x Hexfall-*.AppImage` then run it. Updates itself. |

**F11** (or **Alt+Enter**) toggles fullscreen. Your run is saved automatically.

**Updates:** the installed Windows version and the AppImage check GitHub for a newer release each time they start, download it in the background, and offer to restart. If you pick *Later*, it installs when you close the game.

## Run from source

Requires Node.js 22+.

```bash
npm install
npm run electron:dev   # desktop window with hot reload
npm run dev            # or play in the browser at http://localhost:5180
```

The Dev Room sandbox is only available in these dev modes.

## Making a release

1. Bump the version and tag it, e.g. `npm version 0.2.0-alpha` (creates the `v0.2.0-alpha` tag). The version must be higher than the last release or players won't be offered it.
2. `git push --follow-tags`
3. GitHub Actions builds the Windows and Linux downloads and attaches them to a **draft** release. Open the Releases page, add notes, and click **Publish**.
4. Once published, players' installed copies pick it up the next time they launch. Drafts are never offered as updates.

Pushing commits without a tag does not make a release.

To build locally instead: `npm run dist:linux` (outputs to `release/`). Windows builds are made by the GitHub workflow.
