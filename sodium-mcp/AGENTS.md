# Working on Sodium MCP

Sodium MCP is a stdio MCP server that drives a local Browser Use Chromium session to inspect a running UI. [README.md](./README.md) is the user-facing spec for every tool, argument and finding; keep it in sync with any behavior change. It is developed in a private monorepo and published to the public `sodium-mcp` repository, so nothing here may reference files outside this folder.

## Layout

- `server.py`: the whole server, a self-contained `uv` script. Dependencies are pinned in its inline `# /// script` header; there's no `pyproject.toml`.
- `observe.js`: the in-page observer that Playwright evaluates as a bare function expression. Don't let a formatter add a leading `;` or wrap it in a module.
- `tests/`: end-to-end checks that run the server over stdio against a running Sodium docs site.

## Rules

- Tool names, arguments and report fields are a public API that agents rely on. Change them deliberately and update the README in the same change.
- Keep responses compact by default. Agents pay for every token; detailed traces are opt-in (`compact: false`, `snapshot: "full"`).
- Work on any page, not just Sodium's. Treat the ui-sdk bridge (`window.sodiumAgent`, `window.sodiumElementOf`) as optional.
- No model API keys and no network services: the server only drives the local browser.

## Checks

Start the docs site (`pnpm dev` at the monorepo root, port 5173), then:

```sh
uv run --script tests/smoke.py http://127.0.0.1:5173
uv run --script tests/refinements.py http://127.0.0.1:5173 1280
uv run --script tests/refinements.py http://127.0.0.1:5173 390
```
