# Components

A component is a ready-to-use, styled UI element. It combines primitives and smaller elements into a visual pattern with clear props, parts and variants. Button, Dialog and Menu each supply a complete interaction that can serve many different tasks.

Sodium’s Toggle wraps the UI SDK Toggle primitive. The caller supplies a label and can control the pressed state. Sodium adds `size` and `variant`, with one stylesheet shared by React and Solid. A toolbar can use it for bold text, and a comparison table can use it to pin a value. Each caller gives the pressed state its meaning. [React Toggle](../sodium/registry/react/ui/toggle.tsx) · [Solid Toggle](../sodium/registry/solid/ui/toggle.tsx) · [Shared styles](../sodium/registry/shared/ui/toggle.css)

[Avatar](https://sodium-ui.dev/components/avatar) displays an image and a fallback. `AvatarGroup` arranges several portraits. To add presence and following, use the [Collaborators block](https://sodium-ui.dev/blocks/collaborator-avatar-group#parts).

When updating a copy that imports `CollaboratorAvatarGroup`, `CollaboratorAvatar` or `CollaboratorAvatarGroupProps` from `@/components/ui/avatar`, install the block and move those imports to `@/components/ui/collaborator-avatar-group`. The original props still work. The [custom portrait example](https://sodium-ui.dev/components/avatar#variant-collaborators) shows how to use `renderAvatar`.

[Attachment List](https://sodium-ui.dev/components/attachment-list#parts) renders files and lets the caller remove them by ID. [Prompt Composer](https://sodium-ui.dev/blocks/prompt-composer) adds the message field, queue, and send or stop action. [Diff Lines](https://sodium-ui.dev/components/diff-lines#parts) renders numbered changes. [Diff Review](https://sodium-ui.dev/blocks/diff-review) adds review decisions.

[Color Swatch](https://sodium-ui.dev/components/color-swatch) and [Copy Button](https://sodium-ui.dev/components/copy-button) give the same unstyled Copy Control different presentations. A swatch displays a color, its value and an optional contrast ratio. A copy button pairs an icon with a label. Both report the result of the clipboard write.

[Data Table](https://sodium-ui.dev/components/data-table) accepts typed columns. Give each row a stable ID so selected records follow the reader across pages and sort changes. A column’s `value` determines ordering, while `renderCell` can format the value or add controls. Use [Table View](https://sodium-ui.dev/primitives/table-view) to filter before paging or export in the same order.

In the registry, `ui()` supplies the `component` layer. Reusable visual effects also belong here. Text Highlight marks a phrase across line breaks and exposes its tone and stroke style. Its motion showcase uses `showcase()` with an explicit `layer: "component"` and appears in [Text & typography](https://sodium-ui.dev/components?group=Text+%26+typography). [Text Highlight source](../sodium/registry/solid/ui/text-highlight.tsx) · [Registry manifest](../sodium/registry/registry.ts)

[Globe](https://sodium-ui.dev/components/globe#parts) centers on a latitude and longitude. Change the coordinates to turn it, or pass `at` in epoch milliseconds to inspect a specific moment. Both the map and `isDaylight(point, at)` use the same [NOAA solar position approximation](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). The day boundary shows the geometric horizon and is approximate around sunrise and sunset.

The globe ships with [Natural Earth land at 1:110m](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) sampled at one-degree intervals. The land file stores pairs of start and end columns along each parallel from south to north. No map service is needed. To rebuild the data, download [the v5.1.2 GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson), run `node sodium/scripts/globe-land.ts /path/to/ne_110m_land.geojson` from the repository root and format the result.

[All composition layers](layering.md)
