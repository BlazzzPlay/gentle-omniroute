<p align="center"><img src="assets/social-preview.png" alt="Gentle OmniRoute: Claude and Codex model discovery for Pi"></p>

<p align="center"><b>English</b> · <a href="README.es.md">Español</a></p>

# gentle-omniroute

A native Pi provider for Claude and Codex models advertised by your OmniRoute instance. Works under Gentle Shell without replacing Anthropic, importing other providers’ keys, or choosing a model for you.

## Install

```sh
pi install git:github.com/BlazzzPlay/gentle-omniroute
```

## Connect

1. Try the package in your GSH profile: `pi --agent-dir /path/to/profile --no-extensions --extension /path/to/gentle-omniroute`. To install it there, use `pi --agent-dir /path/to/profile install /path/to/gentle-omniroute`. Do not load the old loose extensions alongside it.
2. In `/login`, choose **OmniRoute**, then **Local** (`http://localhost:20128/v1` on the Pi host) or **Custom URL**. Enter the API base, such as `https://router.example/v1`, not `/models`. HTTP is allowed only on loopback. If you start Pi with a different `OMNIROUTE_BASE_URL`, it also appears as **Configured** and keeps its own login scope.
3. Check the destination, paste the key in the masked field and press Enter. Esc cancels. Pi stores the selected URL with the key in your profile. Logging in again replaces the previous login in that scope. Never paste the key in chat; the selected router receives it.
4. Open `/model`. One authenticated catalog request discovers both transports. To fetch immediately, run `/omni-models refresh`.

`/omni-models status` reports the count and source; `/omni-claude` and `/omni-codex` are aliases. Only advertised `cc/claude-*` and `codex/*` IDs are registered. No models are preloaded. Codex effort aliases are hidden when their base is advertised.

An empty authorized catalog or an access denial clears the active list. HTTP 401/403 reports `access denied` and points to `/login`; a successful empty catalog reports `0 models (live)`. Offline discovery uses only the cache for the current endpoint and login; logging in again starts a new cache scope. Private caching uses Linux `/proc/self/fd` and requires a private (0700) agent directory. A cache write failure does not prevent live discovery and is reported by `status`. After an offline restart, only the last successfully persisted snapshot is available. Old credentials and caches are not migrated.

## Development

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
