# Desktop installer development

Use Rust stable and the [Tauri 2 desktop prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS. Run these commands from `installer/`:

```sh
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
cargo build --locked
```

The UI and provider sources are embedded at compile time. Opening the app detects profiles; clicking Install writes only to the selected targets. Use an isolated user account for interactive testing. No API key is needed. The profile locations are `PI_CODING_AGENT_DIR` or `~/.pi/agent`, and either `~/.gentle-shell/agent` or `~/.local/share/gshl/agent`. Two Shell profiles are ambiguous. Existing conflicting extension files are not replaced.

The combined option compares the installed catalog with the exact upstream 5.4.0 inputs under `catalog/` (Gentle Shell, MIT). Check the generated runtime with `node scripts/build-runtime-modules.mjs --check` from a disposable Shell copy after installation. The Windows supervisor-managed installation and frozen bundles are not native patch targets. Do not change their permissions or bypass their update mechanisms.

The **Desktop installer** workflow builds x86-64 Linux AppImage and Windows NSIS packages, plus Intel and Apple Silicon macOS DMGs. Run it manually or on a version tag. Download test builds from the workflow artifacts. The workflow does not publish or sign releases.
