<p align="center"><img src="assets/social-preview.png" alt="Gentle OmniRoute: descubrimiento de modelos Claude y Codex para Pi"></p>

<p align="center"><a href="README.md">English</a> · <b>Español</b></p>

# gentle-omniroute

Descubrí los modelos Claude y Codex que ofrece tu instancia de OmniRoute. Usá la extensión de Pi o la integración local para [Gentle Shell](https://github.com/Gentleman-Programming/gentle-shell) y [Gentle Shell GPUI](https://github.com/Gentleman-Programming/gentle-shell-gpui). Elegí una sola instalación por perfil.

## Instalador gráfico (versión preliminar)

Abrí **Gentle OmniRoute**, revisá la ruta de cada perfil, elegí las aplicaciones y hacé clic en **Instalar**. Reinicialas e iniciá sesión en OmniRoute desde la aplicación correspondiente. El instalador nunca pide tu clave. No instales una segunda copia sobre un paquete de Git.

- **Pi** y **Gentle Shell** independiente: el instalador busca perfiles existentes, no programas en ejecución. Si falta el perfil, abrí la aplicación una vez. Instalar solo Shell no agrega el inicio de sesión en GPUI.
- **Gentle Shell + GPUI**: la opción conjunta registra ambas aplicaciones en una instalación de usuario compatible de `gentle-pi` 5.4.0 sin modificar en `~/.local/share/gshl/current`. Modifica el catálogo nativo de esa versión. Las actualizaciones pueden reemplazarlo.
- **Windows 11 — perfil compartido de Shell y GPUI**: si tu instalación independiente usa `%USERPROFILE%\.gentle-shell\agent`, elegí **Gentle Shell + GPUI**. Instalá una sola vez; si ya figura instalado, hacé clic en **Configurar proveedor**. Se abre Pi con ese perfil. En Pi, usá `/login` → **OmniRoute**, elegí la dirección e ingresá allí la clave. Cerrá Pi, reiniciá GPUI y revisá el selector de modelos en una sesión nueva. El diálogo Proveedores puede seguir sin listar extensiones externas. Funciona solo si GPUI usa ese mismo perfil. No se copian claves y la variable de perfil solo se aplica al proceso que se abre.
  **Configurar proveedor** admite el lanzador oficial de Pi para Windows (`%USERPROFILE%\.pi\agent\bin\pi-launcher.js` con Node en el PATH), `pi.exe` en el PATH o una instalación global compatible de npm. La ruta del lanzador es independiente del perfil de Shell que se usa para iniciar sesión.
- **Instalaciones administradas de Windows**: el instalador no las modifica. No se modifica el catálogo nativo de GPUI en Windows. No uses el instalador manual sobre la instalación administrada.

Esta versión preliminar se probó en Linux. El flujo de compilación genera paquetes de prueba, no una versión pública firmada. Consultá la [guía de desarrollo](installer/README.md).

## Pi independiente

```sh
pi install git:github.com/BlazzzPlay/gentle-omniroute
```

Para actualizar la extensión, ejecutá `pi update` y reiniciá Pi.

## Gentle Shell 5.4.0 y GPUI

Ejecutá el siguiente comando una sola vez sobre una instalación confiable y sin modificar de `gentle-pi` 5.4.0. Es un cambio local, no una versión oficial de Shell. No cargues también la extensión independiente en ese perfil de Shell.

```sh
git clone --branch v0.3.0 --depth 1 https://github.com/BlazzzPlay/gentle-omniroute.git
cd gentle-omniroute
node shell/register.mjs "$HOME/.local/share/gshl/current"
```

Reiniciá ambas aplicaciones. Elegí OmniRoute en Proveedores de GPUI o usá `/login omniroute` en Shell. Elegí Local o Custom URL y después ingresá la clave. Para compartir el inicio de sesión, ambas aplicaciones deben usar la misma instalación de Shell y el mismo perfil. El instalador agrega la extensión y regenera el catálogo nativo de GPUI. Reinstalar una versión limpia de Shell elimina el cambio y las actualizaciones pueden reemplazarlo. No uses este instalador en otra versión.

## Conectar

1. Abrí `/login` en Pi o Shell, o **Proveedores** en GPUI.
2. Elegí **OmniRoute** y después **Local** (`http://localhost:20128/v1` en el equipo donde corre Pi) o **Custom URL**. Ingresá la base de la API, por ejemplo `https://router.ejemplo/v1`, sin `/models`. Solo se admite HTTP en loopback. Si iniciás Pi con otra `OMNIROUTE_BASE_URL`, también aparece como **Configured** y conserva su propio ámbito de credenciales.
3. Verificá el destino, pegá la clave en el campo oculto y confirmá con Enter. Esc cancela. Pi guarda la URL junto con la clave en tu perfil. Volver a iniciar sesión reemplaza la credencial anterior de ese ámbito. No pegues la clave en el chat; el servidor elegido la recibe.
4. Abrí `/model`. Cada consulta autenticada lee `/models` una sola vez para ambos transportes. Si necesitás actualizar inmediatamente, usá `/omni-models refresh`.

`/omni-models status` muestra el total y el origen del catálogo. `/omni-claude` y `/omni-codex` son alias del mismo comando. Solo se registran IDs compatibles `cc/claude-*` y `codex/*` anunciados, sin precargas. Los alias de esfuerzo de Codex se omiten si está disponible su modelo base.

Una respuesta vacía o acceso denegado borra la lista activa. Ante HTTP 401/403, el estado indica `access denied` y sugiere `/login`; un catálogo vacío válido muestra `0 models (live)`. Sin red se usa, si existe, la caché de ese endpoint y ese inicio de sesión; iniciar sesión otra vez crea un ámbito nuevo. La caché privada usa `/proc/self/fd` de Linux y requiere un directorio de agente privado (0700). Si no se puede escribir, el catálogo en vivo sigue funcionando y `status` informa el fallo. Si reiniciás sin red después de ese fallo, solo queda la última copia que sí se pudo guardar. No se migran cachés ni credenciales antiguas.

## Desarrollo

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
