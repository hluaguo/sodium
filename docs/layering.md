# Sodium composition layers

Choose a layer by asking what someone can take from Sodium and reuse in their own app.

| Layer                       | What the consumer gets                                                          | Example                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [Primitives](primitives.md) | Reusable behavior supplied by UI SDK or Sodium.                                 | UI SDK’s Toggle primitive handles pressed state. Sodium’s Hover Collection tracks the pointer across gaps. |
| [Components](components.md) | A reusable control or visual effect with its own rendering and public API.      | Sodium’s Toggle adds sizes and visual variants to the UI SDK primitive.                                    |
| [Blocks](blocks.md)         | A working interface for a task, with data and callbacks supplied by the caller. | Comparison Table lets a reader compare metrics and pin a value.                                            |
| [Templates](templates.md)   | A complete page composed from blocks.                                           | A benchmark report is a possible first template.                                                           |

## Registering an item

- Set the composition layer in the [definitions](../sodium/registry/definitions/). The `ui()` helper supplies `component`, and `freeBlock()` defaults to `block`. A reusable effect shown in the motion catalog can set `layer: "component"` explicitly.
- Declare installable Sodium dependencies in `registryDependencies`. An item can depend on its own layer or a lower one. Theme styles support every layer and carry `layer: null`.
- Keep the item's registry name, install targets, and demo URL stable when classifying it. Text Highlight has the `component` layer, the `Motion` category, and the existing `/blocks/text-highlight` showcase URL.
- Check the published classification in `meta.layer` on the generated registry item or index entry. Sodium MCP exposes it as `layer` in lookup and search results. Run `pnpm test:registry` from `sodium/` to verify the dependency direction and generated metadata.

[Registry contracts](../sodium/registry/contracts.ts) · [Registry manifest](../sodium/registry/registry.ts) · [Registry tests](../sodium/tests/registry.test.ts) · [Contribution guide](../sodium/AGENTS.md)
