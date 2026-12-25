---
name: sodium-cli
description: Use the Sodium CLI for one-shot component searches, layout and accessibility checks in CI, copying components and frames into a project, or motion recordings and comparisons from a shell without an MCP connection.
---

# Run Sodium from a shell

Use `npx sodium-mcp <command>` or the `sodium` binary installed by the `sodium-mcp` package. Always include a command. A bare invocation starts the stdio server. One-shot commands load no MCP tool definitions into the agent’s context and print one JSON report. Use `npx sodium-mcp --help` for flags.

## Find a component or recipe

```sh
npx sodium-mcp components "copy to clipboard" --limit 5
npx sodium-mcp components --name copy-button --framework react --source example --lines 40
npx sodium-mcp components "spreadsheet" --recipe
npx sodium-mcp components --recipe export-table-csv --tokens tailwind
```

Search uses the public registry or a local mirror set by `SODIUM_REGISTRY_URL`. It needs no Chromium. Match `--framework` to the project (default Solid). For `matchMode: "partial"`, check that the result covers the requested behavior before choosing it. Use a returned name for source and a recipe slug for steps and install order.

## Add it to the project

```sh
npx sodium-mcp add copy-button
npx sodium-mcp add sign-in curve-editor --framework react --tokens tailwind --json
```

`add` copies components, blocks, templates, primitives and frames with their dependencies into `./src`. Set another folder with `--to`. Check `kept` in the JSON for files the user edited and leave them alone unless asked to use `--overwrite`. Run the `install` command from the report, then follow each entry in `steps`. If `--help` does not list `add`, run `npx sodium-mcp@latest`.

## Check a running page

Use the app’s URL and a unique CSS selector for the control under test. Each invocation opens a fresh local Chrome or Chromium session. Set `CHROME_PATH` if the executable is outside the usual locations.

```sh
url=http://localhost:5173
npx sodium-mcp inspect "$url" --viewports 360,768,1280 --a11y --fail-on-findings
npx sodium-mcp inspect "$url" --region '#save' --style color --out save.jpg
```

Inspection skips screenshots unless you pass `--out`. In CI, keep the JSON even when the command exits with code 2. That means `--fail-on-findings` found a positive `auditSummary.total` or `accessibility.total` at one or more widths. Check each viewport for findings and errors. Exit 1 means the command failed.

## Record or compare motion

```sh
npx sodium-mcp capture "$url" --click '#save' --region target --frames 7 --out save-strip.jpg
npx sodium-mcp compare --url "$url" --click '#save' --reduced-motion-candidate --diff --out motion.jpg
```

If `--help` lists `--video`, add `--video save.mp4` to the capture command to encode the same take with local FFmpeg and libx264. Use fresh output paths. The clip is silent and follows the recorded timestamps. For an edited product video, use the `sodium-motion` skill.

Choose one input such as `--hover`, `--focus`, `--key Tab` or `--idle`. Omit the crop for overlays outside the target. To compare builds, replace `--url "$url" --reduced-motion-candidate` with two URLs in baseline, candidate order. Check `visualDiff`, `measurements` and `framePairs` at matching elapsed times. Report the input, viewport and effect on the final state, with the JPEG path when requested.
