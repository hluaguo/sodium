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

## Follow the installed source

1. [Cubic Bézier](https://sodium-ui.dev/primitives/cubic-bezier) parses, samples and serializes a curve without rendering anything.
2. [Easing Editor](https://sodium-ui.dev/components/easing-editor#parts) draws the curve. Drag a handle or change one of its four numeric coordinates. The component exposes one curve value.
3. [Motion Editor](https://sodium-ui.dev/blocks/motion-editor#parts) combines Easing Editor with a duration slider, a CSS input and copy and apply controls. The block edits a complete timing function and duration.
4. [Motion Studio](https://sodium-ui.dev/templates/motion-studio#parts) connects Motion Editor and Motion Comparison. Edit a curve, compare it against a reference, then share the session or export CSS.

Open **Parts** on an item to follow its direct imports and consumers. For a styled wrapper such as [Dialog](https://sodium-ui.dev/components/dialog#parts), the **UI SDK** row links to the unstyled control for the selected framework. **Install** also lists the dependencies of the Sodium imports. The complete example may add controls of its own.

Sodium MCP follows the same links. Ask `sodium_components` for `{"parts_of":"motion-studio","layer":"block"}` to find its two sections. Use `{"uses":"easing-editor","direct":true}` to find direct consumers. Leave out `direct` to follow the full chain.

## Updating an existing copy

- **Page links.** [Prompt Composer](https://sodium-ui.dev/blocks/prompt-composer), [Terminal](https://sodium-ui.dev/blocks/terminal) and other complete sections now live under `/blocks`. Reusable effects such as [Text Highlight](https://sodium-ui.dev/components/text-highlight) live under `/components`. The [redirect map](../site/lib/redirects.ts) covers old page URLs. Registry names and preview IDs stay the same.
- **Imports.** Keep using `@/components/ui/<name>` across all styled layers. If you used collaborator presence or following, [install the Collaborators block and move the three collaborator exports](components.md) out of your Avatar import. Ordinary Avatar and AvatarGroup imports stay put.
- **Dependencies.** Refresh the installation list before copying over a section. For example, Diff Review now imports Diff Lines. Check for local edits before replacing shared files. [Compare registry snapshots](../sodium/README.md#pin-and-upgrade-a-registry) to review transitive changes.
- **Agents.** Use `meta.layer` to classify registry items and `meta.resources.page` for their public links. Copy controls in Brand Kit, Message, Terminal and Comparison Table expose the `copy` action. Refresh the live snapshot before replaying stored steps.

## Before registering an item

- Describe the unit a consumer installs. A standalone animated treatment belongs with components. A section for comparing and scrubbing motion belongs with blocks. Motion is a capability shared by layers.
- Check the imports of the installed implementation. Controls used only by an example stay in the example. A recipe demonstrates a combination and keeps each item's existing layer.
- Build a block with at least two distinct components and a template with at least two distinct blocks. The registry compiler checks the UI imports in both frameworks. Type-only imports, re-exports and demo fixtures do not count toward composition.
- Declare direct Sodium dependencies in `registryDependencies`. Each item may use its own layer and layers below it. Theme files supply tokens across layers and carry `layer: null`.
- Set the layer in the [registry definitions](../sodium/registry/definitions/). Keep names, source targets and links to existing examples working when moving an item.
- Check the catalog, navigation, search, generated `meta.layer` and the `layer` returned by Sodium MCP. Run `pnpm --dir sodium test:registry` to check the dependency graph and published metadata.

[Registry contracts](../sodium/registry/contracts.ts) · [Registry manifest](../sodium/registry/registry.ts) · [Contribution guide](../sodium/AGENTS.md)
