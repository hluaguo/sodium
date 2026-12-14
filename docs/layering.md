# Sodium composition layers

Choose the smallest unit someone can reuse as a whole. Start with the public API and the installed source. A demo can show a whole workflow around a single control.

| Layer                      | What you take                                                                                | What you supply                                            | Examples                                                   |
| -------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| [Primitive](primitives.md) | One small, stable, unstyled mechanism for interaction, state, layout or computation          | Markup, appearance and the meaning of the action           | Press and focus behavior, pointer tracking, grid placement |
| [Component](components.md) | A ready-to-use, styled UI element with clear props, parts and variants                       | Content, values and event handlers                         | Button, Dialog, Menu, Toggle                               |
| [Block](blocks.md)         | A complete section that coordinates multiple components for one task                         | Application data, callbacks and a place on the page        | Sign In, CSV Import, Comparison Table                      |
| [Template](templates.md)   | A full-page or multi-page application blueprint connecting blocks, components and primitives | Real data sources, business rules and application services | Data Explorer, Benchmark Report, Portfolio                 |

## Where to draw the boundary

**Primitives** handle foundational behavior. A control primitive can own focus, keyboard navigation, pointer capture, accessibility attributes and controlled state. A layout primitive can calculate track positions. Keep each contract narrow and independent of theme, typography, product copy and demo data. Prefer an existing UI SDK primitive when it already owns the interaction.

**Components** give a pattern its visual design. Compose primitives and smaller elements, apply Sodium tokens, and expose the choices a caller needs through props and variants. A dropdown menu can have a trigger, a popover, nested items and keyboard navigation while still delivering one styled control.

**Blocks** put components to work together. A sign-in form coordinates fields, a password input, a checkbox and a submit button. The section owns validation and submission feedback. The host supplies authentication. When building a section, reuse the existing controls first. Extract missing controls or unstyled behavior where the same interaction would be useful elsewhere.

**Templates** connect sections across an end-to-end experience. They own page layout, navigation and the state that crosses section boundaries. Data Explorer takes a reader from opening a file through filtering and inspecting records to exporting the result. Each section remains usable on another page.

## Follow one interaction

1. [Hover Collection](https://sodium-ui.dev/primitives#hover-collection) tracks the active item across gaps. UI SDK supplies the unstyled pressed-state behavior.
2. [Toggle](https://sodium-ui.dev/components/toggle) adds a visible pressed state, sizes and focus treatment.
3. [Comparison Table](https://sodium-ui.dev/blocks/comparison-table) combines those controls with a metric grid and a pinned-value readout.
4. [Benchmark Report](https://sodium-ui.dev/templates/benchmark-report) coordinates the table, release selection and a distribution explorer. Pinning a result changes the samples shown in the report.

## Before registering an item

- Describe the unit a consumer installs. A standalone animated treatment belongs with components. A section for comparing and scrubbing motion belongs with blocks. Motion is a capability shared by layers.
- Check the imports of the installed implementation. Controls used only by an example stay in the example. A recipe demonstrates a combination and keeps each item's existing layer.
- Declare direct Sodium dependencies in `registryDependencies`. Each item may use its own layer and layers below it. Theme files supply tokens across layers and carry `layer: null`.
- Set the layer in the [registry definitions](../sodium/registry/definitions/). Keep names, source targets and links to existing examples working when moving an item.
- Check the catalog, navigation, search, generated `meta.layer` and the `layer` returned by Sodium MCP. Run `pnpm --dir sodium test:registry` to check the dependency graph and published metadata.

[Registry contracts](../sodium/registry/contracts.ts) · [Registry manifest](../sodium/registry/registry.ts) · [Contribution guide](../sodium/AGENTS.md)
