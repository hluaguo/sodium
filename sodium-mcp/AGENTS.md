# Working on Sodium MCP

Sodium MCP is a stdio MCP server, written in TypeScript, for building motion UI: it drives a local headless Chromium through Playwright to inspect and record a running UI, and looks up Sodium's component registry. [README.md](./README.md) is the user-facing spec for every tool, argument and finding; keep it in sync with any behavior change. It lives in the `sodium-mcp/` folder of the public Sodium monorepo. Never import from the site.

## Layout

- `src/cli.ts`: the stdio entry point. `src/server.ts` builds the `McpServer` and its instructions.
- `src/cli-add.ts` copies library items into a project. `src/cli-frames.ts` starts the Frames kit from the checkout, `SODIUM_FRAMES_DIR` or the copy `src/frames-kit.ts` downloads.
- `src/tools/`: one module per tool group. Each tool is a `defineTool` with a zod input schema and MCP annotations; `define.ts` registers them, serializes calls (they share one page), turns errors into `{"error": ...}` and appends console reports. `index.ts` lists the tools.
- `src/browser/`: launching Chrome, the session (one context and page, network rules, saved captures) and the console log.
- `src/page/`: code that runs against the page. `observe.js` is the in-page observer, evaluated as a bare function expression; don't let a formatter add a leading `;` or wrap it in a module. `targets.ts` resolves targets, `bridge.ts` reads and drives the optional ui-sdk bridge, `scripts.ts` holds the other page functions.
- `src/capture/`: recording an interaction (`record.ts`), its inputs, recorders, compaction, findings and comparison, and the capture store.
- `src/images/`: JPEG crops, filmstrips, comparison sheets and pixel diffs with `@napi-rs/canvas`.
- `src/registry/`: the registry client and the live bridge check.
- The build copies the public skills listed in [../skills/registry.ts](../skills/registry.ts) to `dist/skills/` for the Claude Code plugin. Edit the root skill files.
- `tests/unit/`: pure-function tests. `tests/smoke.ts` and `tests/refinements.ts`: end-to-end checks over stdio against a running Sodium docs site, through `tests/harness.ts`.

## Rules

- Tool names, arguments and report fields are a public API that agents rely on. Change them deliberately and update the README in the same change.
- Keep responses compact by default. Agents pay for every token; detailed traces are opt-in (`compact: false`, `snapshot: "full"`).
- Work on any page in any framework, not just Sodium's. Treat the ui-sdk bridge (`window.sodiumAgent`, `window.sodiumElementOf`) as optional: it makes results better, never required.
- No model API keys. The only network service is sodium-ui.dev: `sodium_components` and `sodium add` read the public registry, and `sodium frames` downloads the Frames kit. Everything else drives the local browser.
- No MCP install tool. The `add` command in `src/cli-add.ts` copies source, keeps edited files and never runs a package manager.
- Write TypeScript that Node.js can run by stripping types (`erasableSyntaxOnly`): no enums, namespaces or parameter properties.

## Checks

```sh
pnpm lint && pnpm format:check && pnpm test && pnpm build
```

Start the docs site (`pnpm dev` at the monorepo root, port 5173), then:

```sh
pnpm test:smoke http://127.0.0.1:5173
pnpm test:refinements http://127.0.0.1:5173 1280
pnpm test:refinements http://127.0.0.1:5173 390
```
