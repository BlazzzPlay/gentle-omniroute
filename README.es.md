<p align="center"><img src="assets/social-preview.png" alt="Gentle OmniRoute: descubrimiento de modelos Claude y Codex para Pi"></p>

<p align="center"><a href="README.md">English</a> · <b>Español</b></p>

# gentle-omniroute

Un proveedor de Pi para los modelos Claude y Codex que anuncia tu OmniRoute. Funciona debajo de Gentle Shell; no reemplaza `anthropic`, no importa claves de otros proveedores y no selecciona un modelo por vos.

## Instalación

```sh
pi install git:github.com/BlazzzPlay/gentle-omniroute
```

## Gentle Shell 5.4.0 y GPUI

Desde esta copia del código, ejecutá el siguiente comando una sola vez sobre una instalación confiable y sin modificar de `gentle-pi` 5.4.0. Es un cambio local, no una versión oficial de Shell. No cargues también la extensión independiente en ese perfil de Shell.

```sh
node shell/register.mjs "$HOME/.local/share/gshl/current"
```

Reiniciá ambas aplicaciones. Elegí OmniRoute en Proveedores de GPUI o usá `/login omniroute` en Shell. Elegí Local o Custom URL y después ingresá la clave. Para compartir el inicio de sesión, ambas aplicaciones deben usar la misma instalación de Shell y el mismo perfil. El instalador agrega la extensión y regenera el catálogo nativo de GPUI. Reinstalar una versión limpia de Shell elimina el cambio y las actualizaciones pueden reemplazarlo. No uses este instalador en otra versión.

## Conectar

1. Cargá el paquete en el perfil de Pi que usa GSH: `pi --agent-dir /ruta/al/perfil --no-extensions --extension /ruta/a/gentle-omniroute`. Para instalarlo en ese perfil, usá `pi --agent-dir /ruta/al/perfil install /ruta/a/gentle-omniroute`. Evitá cargar a la vez las extensiones sueltas anteriores.
2. En `/login`, elegí **OmniRoute** y después **Local** (`http://localhost:20128/v1` en el equipo donde corre Pi) o **Custom URL**. Ingresá la base de la API, por ejemplo `https://router.ejemplo/v1`, sin `/models`. Solo se admite HTTP en loopback. Si iniciás Pi con otra `OMNIROUTE_BASE_URL`, también aparece como **Configured** y conserva su propio ámbito de credenciales.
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
