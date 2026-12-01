<p align="center"><img src="assets/social-preview.png" alt="Gentle OmniRoute: descubrimiento de modelos Claude y Codex para Pi"></p>

<p align="center"><a href="README.md">English</a> · <b>Español</b></p>

# gentle-omniroute

Un proveedor de Pi para los modelos Claude y Codex que anuncia tu OmniRoute. Funciona debajo de Gentle Shell; no reemplaza `anthropic`, no importa claves de otros proveedores y no selecciona un modelo por vos.

## Instalación

```sh
pi install git:github.com/BlazzzPlay/gentle-omniroute
```

## Conectar

1. Cargá el paquete en el perfil de Pi que usa GSH: `pi --agent-dir /ruta/al/perfil --no-extensions --extension /ruta/a/gentle-omniroute`. Para instalarlo en ese perfil, usá `pi --agent-dir /ruta/al/perfil install /ruta/a/gentle-omniroute`. Evitá cargar a la vez las extensiones sueltas anteriores.
2. El endpoint predeterminado es `http://localhost:20128/v1`, visto desde el proceso de Pi. Para otro router, definí `OMNIROUTE_BASE_URL=https://router.ejemplo/v1` al iniciar Pi/GSH. Usá la base de la API, no `/models`. Solo se admite HTTP en loopback; para servidores remotos usá HTTPS.
3. En el modo interactivo elegí **OmniRoute** en `/login`. Verificá la URL que aparece, pegá la clave en la entrada oculta y confirmá con Enter (Esc cancela). Pi la guarda en el almacén de credenciales del perfil. No la pegues en el chat. La clave identifica tu cuenta ante el servidor: oculta no significa anónima.
4. Abrí `/model`. Cada consulta autenticada lee `/models` una sola vez para ambos transportes. Si necesitás actualizar inmediatamente, usá `/omni-models refresh`. Cambiar de endpoint selecciona otro ámbito de credenciales; iniciá sesión para el nuevo servidor.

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
