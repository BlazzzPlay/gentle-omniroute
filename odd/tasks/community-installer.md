# Community desktop installer
Approved v0.4.0 scope: Tauri 2 + Rust, installer GUI, detection and artifact workflow.

## Specs
S1 “podemos usar otro proseso mas facil que colocar comandos en consola ua qye esto tiene que ser para toda la comunidad”
S2 “para los 2 en pi solo ya carga bien pero falta gentle shell y gpui”
S3 “en windows no me funciono no aparese en Gentle Shell  ni Gentle Shell”
S4 “vamos” (approved proposal: “Instalador gráfico y detección automática”, “Interfaz en español e inglés.”, “GitHub Actions para generar los paquetes de cada plataforma.”)

## Tasks
T1 [x] S1-S3 Detect and install without secrets | worker | d96b55e
T2 [x] S1,S4 Desktop UI | worker | 70ae028
T3 [x] S1-S4 Tauri bridge, packaging and CI | parent | 4c7ec26
T4 [x] S1-S4 Verify and document | independent | 9d4e15a, fb06981

## Log
L1 podemos usar otro proseso mas facil que colocar comandos en consola ua qye esto tiene que ser para toda la comunidad
L2 vamos
L3 Windows managed installations have no established safe runtime patch contract; do not modify managed or frozen runtimes. GPUI shares the Shell catalog. Scope excludes v0.5 update, uninstall and repair.
L4 T1 RED 3 failures, GREEN 3 passed. T2 syntax passed. Live UI checks in T4.
L5 Native registration RED unsupported, GREEN 4/4. Linux debug build and clippy passed. CI targets configured, not run.
L6 Linux virtual display: Pi and combined native registration, Spanish switch, GPUI login helper and shared synthetic credentials verified. Windows behavior pending user validation; managed registration unsupported.
L7 lo piblicamos y generamos y yo pruebo en windows y valido
