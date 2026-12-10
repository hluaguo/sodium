# Templates

A template composes blocks into a complete page. It owns the page layout and any state that multiple blocks need to share. Each block keeps its own task and can still be used on another page.

For example, a benchmark report could put a release selector above a Comparison Table and a findings section. The template would use the selected release to supply both sections with the same dataset. The table would still own keyboard navigation and value pinning. [Comparison Table example](../sodium/registry/solid/examples/comparison-table.tsx)

Sodium reserves the `template` layer for its first installable page composition. The benchmark report is a design example. A candidate is ready for this layer when its page layout and coordination between blocks are themselves useful to copy into an application. [Registry layer definitions](../sodium/registry/registry.ts)

[All composition layers](layering.md)
