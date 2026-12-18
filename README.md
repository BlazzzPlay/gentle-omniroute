<p align="center"><img src="assets/social-preview.png" alt="Gentle OmniRoute: Claude and Codex model discovery for Pi"></p>

<p align="center"><b>English</b> · <a href="README.es.md">Español</a></p>

# gentle-omniroute

Discover the Claude and Codex models advertised by your OmniRoute instance. Use the Pi extension or the local integration for [Gentle Shell](https://github.com/Gentleman-Programming/gentle-shell) and [Gentle Shell GPUI](https://github.com/Gentleman-Programming/gentle-shell-gpui). Choose one installation per profile.

## Download Gentle OmniRoute v0.4.0

- [Windows x64 (.exe)](https://github.com/BlazzzPlay/gentle-omniroute/releases/download/v0.4.0/Gentle-OmniRoute-0.4.0-Windows-x64-Setup.exe)
- [Linux x64 (.AppImage)](https://github.com/BlazzzPlay/gentle-omniroute/releases/download/v0.4.0/Gentle-OmniRoute-0.4.0-Linux-x64.AppImage)
- [macOS Apple Silicon (.dmg)](https://github.com/BlazzzPlay/gentle-omniroute/releases/download/v0.4.0/Gentle-OmniRoute-0.4.0-macOS-arm64.dmg)
- [macOS Intel (.dmg)](https://github.com/BlazzzPlay/gentle-omniroute/releases/download/v0.4.0/Gentle-OmniRoute-0.4.0-macOS-x64.dmg)

**These packages are unsigned.** Your system may show a warning. Check the source and compare the file’s SHA-256 hash with [SHA256SUMS.txt](https://github.com/BlazzzPlay/gentle-omniroute/releases/download/v0.4.0/SHA256SUMS.txt) before opening it.

## Windows 11: set up Gentle Shell + GPUI without opening PowerShell

You need Pi installed and both Shell and GPUI using the same profile: `%USERPROFILE%\.gentle-shell\agent`.

1. Open the .exe, follow the setup wizard and open **Gentle OmniRoute**.
2. Choose **Gentle Shell + GPUI**, check the profile path and click **Install**. If already installed, skip to the next step. Do not install a second copy over a Git package.
3. Click **Configure provider**. Pi opens with the Shell profile. In Pi, type `/login`, choose **OmniRoute**, check the endpoint and enter your key in the masked field. The installer never asks for your key.
4. Exit Pi and restart GPUI. In a new session, select an OmniRoute model in the model picker and send a message to check that it replies. **Providers** may still omit OmniRoute.

The profile override applies only to the launched process. No keys are copied.

## Other installations and limits

Open **Gentle OmniRoute**, check the profile paths, select your apps and click **Install**. Restart them and follow [Connect](#connect). Do not install a second copy over a Git package.

- **Pi** and standalone **Gentle Shell**: the installer looks for existing agent profiles, not running programs. Start the host once if its profile is missing. A Shell-only installation does not add GPUI sign-in.
- **Gentle Shell + GPUI (native catalog outside Windows)**: the combined option registers both hosts on a matching, pristine `gentle-pi` 5.4.0 user release under `~/.local/share/gshl/current`. This modifies that release’s native catalog. Updates may replace it.
- **Configure provider** can open the official Windows Pi launcher (`%USERPROFILE%\.pi\agent\bin\pi-launcher.js` with Node on PATH), a `pi.exe` on PATH, or a supported global npm install. The launcher location is separate from the Shell profile used for sign-in.
- **Managed Windows installations**: the installer does not modify these installations. Native catalog registration on Windows is not supported. Do not point the manual registrar at the managed installation.

## Connect

1. Open `/login` in Pi or Shell, or **Providers** in GPUI.
2. Choose **OmniRoute**, then **Local** (`http://localhost:20128/v1` on the Pi host) or **Custom URL**. Enter the API base, such as `https://router.example/v1`, not `/models`. HTTP is allowed only on loopback. If you start Pi with a different `OMNIROUTE_BASE_URL`, it also appears as **Configured** and keeps its own login scope.
3. Check the destination, paste the key in the masked field and press Enter. Esc cancels. Pi stores the selected URL with the key in your profile. Logging in again replaces the previous login in that scope. Never paste the key in chat; the selected router receives it.
4. Open `/model`. One authenticated catalog request discovers both transports. To fetch immediately, run `/omni-models refresh`.

`/omni-models status` reports the count and source; `/omni-claude` and `/omni-codex` are aliases. Only advertised `cc/claude-*` and `codex/*` IDs are registered. No models are preloaded. Codex effort aliases are hidden when their base is advertised.

An empty authorized catalog or an access denial clears the active list. HTTP 401/403 reports `access denied` and points to `/login`; a successful empty catalog reports `0 models (live)`. Offline discovery uses only the cache for the current endpoint and login; logging in again starts a new cache scope. Private caching uses Linux `/proc/self/fd` and requires a private (0700) agent directory. A cache write failure does not prevent live discovery and is reported by `status`. After an offline restart, only the last successfully persisted snapshot is available. Old credentials and caches are not migrated.

## Manual alternatives

### Standalone Pi

```sh
pi install git:github.com/BlazzzPlay/gentle-omniroute
```

To update the extension, run `pi update` and restart Pi.

### Gentle Shell 5.4.0 and GPUI

Run the following once against a trusted, unmodified `gentle-pi` 5.4.0 installation. This is a local modification, not an official Shell release. Do not also load the standalone extension in that Shell profile.

```sh
git clone --branch v0.4.0 --depth 1 https://github.com/BlazzzPlay/gentle-omniroute.git
cd gentle-omniroute
node shell/register.mjs "$HOME/.local/share/gshl/current"
```

Restart both apps. Choose OmniRoute under Providers in GPUI or use `/login omniroute` in Shell. Choose Local or Custom URL, then enter the key. Both apps must use the same Shell installation and agent profile to share the login. The installer adds the extension and regenerates the native provider catalog used by GPUI. Reinstalling a clean Shell release removes the modification; updates may replace it. Do not run this installer against a different version.

## Development

[Installer development guide](installer/README.md).

`npm test` runs isolated tests with synthetic credentials. `npm run check` checks syntax. Neither requires a router or real credentials.

Maintainers: [Versioning and release criteria](VERSIONING.md).

## Built with Gentle-AI

<div align="center">

<a href="https://github.com/Gentleman-Programming/gentle-ai">
  <img width="320" src="https://raw.githubusercontent.com/Gentleman-Programming/gentle-ai/main/docs/assets/brand/built-with-gentle-ai.png" alt="Built with Gentle-AI" />
</a>

</div>

## License

[MIT](LICENSE).
