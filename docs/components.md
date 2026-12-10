# Components

A component provides a reusable control or visual effect. Its public API describes what a caller can render, configure, or interact with.

Sodium’s Toggle wraps the UI SDK Toggle primitive. The caller supplies a label and can control the pressed state. Sodium adds `size` and `variant`, with one stylesheet shared by React and Solid. A toolbar can use it for bold text, and a comparison table can use it to pin a value. Each caller gives the pressed state its meaning. [React Toggle](../sodium/registry/react/ui/toggle.tsx) · [Solid Toggle](../sodium/registry/solid/ui/toggle.tsx) · [Shared styles](../sodium/registry/shared/ui/toggle.css)

In the registry, `ui()` supplies the `component` layer. Reusable visual effects also belong here. Text Highlight marks a phrase across line breaks and exposes its tone and stroke style. Its motion showcase uses `freeBlock()` with an explicit `layer: "component"` and keeps its existing demo route. [Text Highlight source](../sodium/registry/solid/ui/text-highlight.tsx) · [Registry manifest](../sodium/registry/registry.ts)

[All composition layers](layering.md)
