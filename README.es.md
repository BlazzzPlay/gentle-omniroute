<p align="center"><img src="assets/social-preview.png" alt="Gentle OmniRoute: descubrimiento de modelos Claude y Codex para Pi"></p>

<p align="center"><a href="README.md">English</a> · <b>Español</b></p>

# gentle-omniroute

Descubrí los modelos Claude y Codex que ofrece tu instancia de OmniRoute. Usá la extensión de Pi o la integración local para [Gentle Shell](https://github.com/Gentleman-Programming/gentle-shell) y [Gentle Shell GPUI](https://github.com/Gentleman-Programming/gentle-shell-gpui). Elegí una sola instalación por perfil.

## Descargá Gentle OmniRoute v0.4.0

- [Windows x64 (.exe)](https://github.com/BlazzzPlay/gentle-omniroute/releases/download/v0.4.0/Gentle-OmniRoute-0.4.0-Windows-x64-Setup.exe)
- [Linux x64 (.AppImage)](https://github.com/BlazzzPlay/gentle-omniroute/releases/download/v0.4.0/Gentle-OmniRoute-0.4.0-Linux-x64.AppImage)
- [macOS Apple Silicon (.dmg)](https://github.com/BlazzzPlay/gentle-omniroute/releases/download/v0.4.0/Gentle-OmniRoute-0.4.0-macOS-arm64.dmg)
- [macOS Intel (.dmg)](https://github.com/BlazzzPlay/gentle-omniroute/releases/download/v0.4.0/Gentle-OmniRoute-0.4.0-macOS-x64.dmg)

**Los paquetes no están firmados.** Tu sistema puede mostrar una advertencia. Verificá el origen y compará el SHA-256 del archivo con [SHA256SUMS.txt](https://github.com/BlazzzPlay/gentle-omniroute/releases/download/v0.4.0/SHA256SUMS.txt) antes de abrirlo.

## Windows 11: configurá Gentle Shell + GPUI sin abrir PowerShell

Necesitás Pi instalado y que Shell y GPUI compartan el perfil `%USERPROFILE%\.gentle-shell\agent`.

1. Abrí el archivo .exe, seguí el asistente y abrí **Gentle OmniRoute**.
2. Elegí **Gentle Shell + GPUI**, revisá la ruta del perfil y hacé clic en **Instalar**. Si ya está instalado, pasá al siguiente paso. No instales otra copia sobre un paquete de Git.
3. Hacé clic en **Configurar proveedor**. Pi se abre con el perfil de Shell. En Pi, escribí `/login`, elegí **OmniRoute**, verificá la dirección e ingresá tu clave en el campo oculto. El instalador nunca pide tu clave.
4. Cerrá Pi y reiniciá GPUI. En una sesión nueva, elegí un modelo de OmniRoute en el selector y enviá un mensaje para comprobar que responde. **Proveedores** puede seguir sin mostrar OmniRoute.

El cambio de perfil solo se aplica al proceso que se abre. No se copian claves.

## Otras instalaciones y límites

Abrí **Gentle OmniRoute**, revisá las rutas, elegí las aplicaciones y hacé clic en **Instalar**. Reinicialas y seguí los pasos de [Conectar](#conectar). No instales otra copia sobre un paquete de Git.

- **Pi** y **Gentle Shell** independiente: el instalador busca perfiles existentes, no programas en ejecución. Si falta el perfil, abrí la aplicación una vez. Instalar solo Shell no agrega el inicio de sesión en GPUI.
- **Gentle Shell + GPUI (catálogo nativo fuera de Windows)**: la opción conjunta registra ambas aplicaciones en una instalación de usuario compatible de `gentle-pi` 5.4.0 sin modificar en `~/.local/share/gshl/current`. Modifica el catálogo nativo de esa versión. Las actualizaciones pueden reemplazarlo.
- **Configurar proveedor** admite el lanzador oficial de Pi para Windows (`%USERPROFILE%\.pi\agent\bin\pi-launcher.js` con Node en el PATH), `pi.exe` en el PATH o una instalación global compatible de npm. La ruta del lanzador es independiente del perfil de Shell que se usa para iniciar sesión.
- **Instalaciones administradas de Windows**: el instalador no las modifica. No se modifica el catálogo nativo de GPUI en Windows. No uses el instalador manual sobre la instalación administrada.

## Conectar

1. Abrí `/login` en Pi o Shell, o **Proveedores** en GPUI.
2. Elegí **OmniRoute** y después **Local** (`http://localhost:20128/v1` en el equipo donde corre Pi) o **Custom URL**. Ingresá la base de la API, por ejemplo `https://router.ejemplo/v1`, sin `/models`. Solo se admite HTTP en loopback. Si iniciás Pi con otra `OMNIROUTE_BASE_URL`, también aparece como **Configured** y conserva su propio ámbito de credenciales.
3. Verificá el destino, pegá la clave en el campo oculto y confirmá con Enter. Esc cancela. Pi guarda la URL junto con la clave en tu perfil. Volver a iniciar sesión reemplaza la credencial anterior de ese ámbito. No pegues la clave en el chat; el servidor elegido la recibe.
4. Abrí `/model`. Cada consulta autenticada lee `/models` una sola vez para ambos transportes. Si necesitás actualizar inmediatamente, usá `/omni-models refresh`.

`/omni-models status` muestra el total y el origen del catálogo. `/omni-claude` y `/omni-codex` son alias del mismo comando. Solo se registran IDs compatibles `cc/claude-*` y `codex/*` anunciados, sin precargas. Los alias de esfuerzo de Codex se omiten si está disponible su modelo base.

Una respuesta vacía o acceso denegado borra la lista activa. Ante HTTP 401/403, el estado indica `access denied` y sugiere `/login`; un catálogo vacío válido muestra `0 models (live)`. Sin red se usa, si existe, la caché de ese endpoint y ese inicio de sesión; iniciar sesión otra vez crea un ámbito nuevo. La caché privada usa `/proc/self/fd` de Linux y requiere un directorio de agente privado (0700). Si no se puede escribir, el catálogo en vivo sigue funcionando y `status` informa el fallo. Si reiniciás sin red después de ese fallo, solo queda la última copia que sí se pudo guardar. No se migran cachés ni credenciales antiguas.

## Alternativas manuales

### Pi independiente

```sh
pi install git:github.com/BlazzzPlay/gentle-omniroute
```

Para actualizar la extensión, ejecutá `pi update` y reiniciá Pi.

### Gentle Shell 5.4.0 y GPUI

Ejecutá el siguiente comando una sola vez sobre una instalación confiable y sin modificar de `gentle-pi` 5.4.0. Es un cambio local, no una versión oficial de Shell. No cargues también la extensión independiente en ese perfil de Shell.

```sh
git clone --branch v0.4.0 --depth 1 https://github.com/BlazzzPlay/gentle-omniroute.git
cd gentle-omniroute
node shell/register.mjs "$HOME/.local/share/gshl/current"
```

Reiniciá ambas aplicaciones. Elegí OmniRoute en Proveedores de GPUI o usá `/login omniroute` en Shell. Elegí Local o Custom URL y después ingresá la clave. Para compartir el inicio de sesión, ambas aplicaciones deben usar la misma instalación de Shell y el mismo perfil. El instalador agrega la extensión y regenera el catálogo nativo de GPUI. Reinstalar una versión limpia de Shell elimina el cambio y las actualizaciones pueden reemplazarlo. No uses este instalador en otra versión.

## Desarrollo

[Guía de desarrollo del instalador](installer/README.md).

`npm test` ejecuta pruebas aisladas con claves ficticias; `npm run check` comprueba la sintaxis. No requieren router ni credenciales reales.

Mantenimiento: [Versionado y criterios de publicación](VERSIONING.md).

## Hecho con Gentle-AI

<div align="center">

<a href="https://github.com/Gentleman-Programming/gentle-ai">
  <img width="320" src="https://raw.githubusercontent.com/Gentleman-Programming/gentle-ai/main/docs/assets/brand/built-with-gentle-ai.png" alt="Built with Gentle-AI" />
</a>

</div>

## Licencia

[MIT](LICENSE).
