# Templates

A template composes blocks into a complete page. It owns the page layout and any state that multiple blocks need to share. Each block keeps its own task and can still be used on another page.

For example, a benchmark report could put a release selector above a Comparison Table and a findings section. The template would use the selected release to supply both sections with the same dataset. The table would still own keyboard navigation and value pinning. [Comparison Table example](../sodium/registry/solid/examples/comparison-table.tsx)

Portfolio is Sodium's first template, at [/templates/portfolio](https://sodium-ui.dev/templates/portfolio). It places a Navbar above an introduction, a Work Grid, an experience Timeline and a contact section. The template owns one piece of shared state: the section being read. It follows the reader with the Scroll Spy primitive and passes the current section to the header, so the header's links mark where you are. When you click a header link, the template scrolls to that section and moves focus there. Each block still works on its own page. [Portfolio source](../sodium/registry/solid/ui/portfolio.tsx) · [Example](../sodium/registry/solid/examples/portfolio.tsx)

Register a template with `freeBlock()` and `layer: "template"`. The docs site lists templates at `/templates`, outside the Blocks catalog. A candidate is ready for this layer when its page layout and coordination between blocks are themselves useful to copy into an application. [Registry layer definitions](../sodium/registry/registry.ts)

[All composition layers](layering.md)
