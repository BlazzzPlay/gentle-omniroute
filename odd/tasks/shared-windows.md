# Shared Windows profile preview
RC2 only; stable release awaits validation.

## Specs
S1 “con esto " $env:PI_CODING_AGENT_DIR = "$HOME\.gentle-shell\agent"  " y liego "pi" esto en ps y windows 11”
S2 “adelante para probarla y aplicar la nueva release oficial si sale bien” — approved “Configurar proveedor” and “Gentle Shell + GPUI” in the desktop installer.

S3 “funciona pero no detecta pi en mi maquina” — “No se pudo abrir Pi. Comprueba que Pi esté instalado y vuelve a intentarlo.”
S4 “Name        : pi.ps1” / “Name        : pi.cmd” / “PS C:\WINDOWS\system32> where.exe node” — Windows 11 official managed Pi under the user’s .pi\agent\bin, Node in Program Files.

## Tasks
T1 [x] S1 Windows profile discovery and Pi launch | worker | bfcb5b9
T2 [x] S1,S2 Bilingual profile configuration UI | worker | d4419a8
T3 [x] S1,S2 Integration, instructions and preview build | parent | 4a15a9f
T4 [x] S2 Windows validation | user validation | 218ee6b

T5 [x] S1,S3-S4 Recognize official Windows Pi launcher | worker | 8cfdf5f
T6 [x] S2-S4 Verify and publish RC4 for retest | parent | 218ee6b

T7 [ ] S2 Stable release | parent | pending

## Log
L1 con esto " $env:PI_CODING_AGENT_DIR = "$HOME\.gentle-shell\agent"  " y liego "pi" esto en ps y windows 11
L2 adelante para probarla y aplicar la nueva release oficial si sale bien
L3 The shared Windows profile is confirmed for this user. No changes to managed installations, credentials or permanent environment. Keep other platform behavior.
L4 Rust RED 3 failures then 7/7; Clippy clean. Chromium synthetic bridge: RED absent button; GREEN bilingual install and existing profile launch, failure handling. 15 JS tests passed. Native console validation pending.
L5 v0.4.0-rc.2 prerelease published; four CI packages and SHA256SUMS.txt checked against remote digests. Waiting for user confirmation on Windows 11 before stable.
L6 funciona pero no detecta pi en mi maquina
L7 PowerShell resolved pi.ps1, pi.cmd and pi under .pi\agent\bin; node.exe under C:\Program Files\nodejs.
L8 Managed launcher fixture: Pi not found on RC2; 8/8 passed after resolution fix. Clippy passed.
L9 RC3 Windows CI failed separator assertion. RC4 corrected path construction, 4 CI jobs passed, 4 binaries and SHA256SUMS verified. Awaiting real Win11 validation.
L10 ahora si  lo reconose y abre pi sin problemas
L11 Sí, recibí una respuesta
L12 User verified the full Windows 11 flow in RC4. Stable candidate retains identical runtime sources.
