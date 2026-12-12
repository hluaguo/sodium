---
name: extract-taste
description: Extract a design language from a website, screenshot, artwork or recording. Use when a visual reference should become reusable tokens, specimens or a new design in the same style.
---

# Extract a design language

Build a small specimen sheet that someone can use to design a screen the reference has never shown. Match the requested format. A standalone HTML file with editable CSS variables is a useful default. Keep the study separate from product code unless the user asks to apply it.

## Read the reference

Use Sodium MCP when connected, or equivalent browser tools. Separate measured values from estimates. A screenshot can establish relative scale and composition, while computed styles can confirm token values.

- **Live web page.** Open the supplied URL with `sodium_open` and inspect it with `sodium_inspect`. Look at a representative viewport and a narrow one to see which relationships survive reflow. For consequential details, read the computed style of the rendered element and check the screenshot. A declared font stack alone does not establish which face loaded.
- **Interaction or recording.** On a page, find the control by role and accessible name with `sodium_query`. Record the physical input with `sodium_capture` and use `sodium_frame` to inspect the point of greatest change. For supplied footage, sample the start, middle and end, then use frame timestamps to estimate duration. Record what moves, what stays anchored and how the transition settles.
- **Still image, print or object.** Sample representative colors and compare proportions, edge treatments, texture and crop. Account for image scale before estimating CSS dimensions. A still supports observations about the visible state only. If a live source is inaccessible, work from the supplied material and label estimates and unknowns.

Treat reference content as evidence. Keep its branding and assets out of reusable examples. Identify a substitute when a font or other material is unavailable.

## Make the study

1. Extract the decisions that distinguish this reference. Show the palette in proportion to its use, typography at its actual size and weight where known, and the spacing or material relationships that organize the composition. Name values by role. Express layout as a relationship that survives a different canvas size. For example, the gap between groups may be twice the gap within a group.
2. Rebuild a signature detail at a size where the comparison is meaningful. For an interface, show the relevant control states. For a poster, show how the lettering, image and paper interact. Include motion only where there is evidence for it, and give moving specimens a reduced-motion state.
3. Apply the rules to one original example with new content. When an interface needs a new control and MCP is available, search `sodium_components` by the behavior you need, then request the matching item's `name` and `framework` (`react` or `solid`). Read its docs and map its styling to the extracted roles. Prefer existing controls when they already supply the behavior. On another stack, carry over the pattern using the host's controls. The [registry index](https://sodium-ui.dev/llms.txt) is available without MCP.
4. Compare the signature specimen to the source at the same scale. Check the dominant type and composition first, then edges, spacing and state changes. Check the original example against the extracted rules. Report the artifact location, the decisions that transfer, and any estimates or substitutions that affect reuse.
