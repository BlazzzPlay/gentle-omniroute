# Shared Windows profile preview
RC2 only; stable release awaits validation.

## Specs
S1 “con esto " $env:PI_CODING_AGENT_DIR = "$HOME\.gentle-shell\agent"  " y liego "pi" esto en ps y windows 11”
S2 “adelante para probarla y aplicar la nueva release oficial si sale bien” — approved “Configurar proveedor” and “Gentle Shell + GPUI” in the desktop installer.

## Tasks
T1 [x] S1 Windows profile discovery and Pi launch | worker | bfcb5b9
T2 [x] S1,S2 Bilingual profile configuration UI | worker | d4419a8
T3 [ ] S1,S2 Integration, instructions and preview build | parent | pending
T4 [ ] S2 Windows validation and stable release | user validation | pending

## Log
L1 con esto " $env:PI_CODING_AGENT_DIR = "$HOME\.gentle-shell\agent"  " y liego "pi" esto en ps y windows 11
L2 adelante para probarla y aplicar la nueva release oficial si sale bien
L3 The shared Windows profile is confirmed for this user. No changes to managed installations, credentials or permanent environment. Keep other platform behavior.
L4 Rust RED 3 failures then 7/7; Clippy clean. Chromium synthetic bridge: RED absent button; GREEN bilingual install and existing profile launch, failure handling. 15 JS tests passed. Native console validation pending.
