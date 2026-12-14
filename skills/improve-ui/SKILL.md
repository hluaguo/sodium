---
name: improve-ui
description: Audit or fix an existing interface around a user task. Use for usability reviews, design handoffs, responsive layout defects, keyboard flow or unclear interaction feedback.
---

# Improve an existing interface

Start with the task a person is trying to finish. For a review, deliver findings. For a handoff, give the implementer the evidence, change location and acceptance check. When asked to fix the interface, carry the supported changes through implementation and verification.

## Establish what happens today

Follow the task from its entry point to its outcome. Identify the relevant route, component, variant and resolved styles. Read design guidance that governs this surface and look at a working sibling for comparison. If the user supplied a style study, use it for the visual decisions it covers.

Use equivalent browser tools if Sodium MCP is unavailable. With MCP, use `sodium_open` at the affected viewport and `sodium_inspect` to see the rendered layout. Locate the control with `sodium_query`. If a ui-sdk bridge is present, `sodium_act` can prepare a starting state. Record the user's actual click, key or pointer path with `sodium_capture` and give the baseline a `save_as` name. On a plain page, use role/name or CSS targets. With only screenshots or source, identify what they establish and which interaction still needs a live check.

## Choose the correction

For each finding, describe the triggering condition, what the person experiences, and the evidence that connects it to a specific owner. Separate a demonstrated obstacle from a preference. For example, a two-line label alone is a design choice. A two-line label that covers the adjacent action at the supported narrow width gives you a reproducible problem.

- **Hierarchy and layout.** Follow the reading order to the next action. Look for competing emphasis, boundaries that obscure grouping, inconsistent type roles, and clipped content at realistic lengths. Adjust the nearest governing token, variant or layout rule. Preserve the product's palette, density, icon language and useful instructions.
- **Interaction.** Try the flow with keyboard, pointer and the input methods the product supports. Check whether secondary actions can be discovered on touch, focus enters and returns predictably, and pending, success or error feedback appears where the action took place. On a cascading menu, test diagonal travel into the submenu before adjusting delays.
- **Motion.** Name the object the user is following. An expanding row can carry its title into a detail view, a menu can open from its trigger, and a reordered item can move between its old and new positions. Use the project's timing tokens and native transition mechanism. Keep input responsive during reversal, keep hit targets steady on hover, and give reduced-motion users the same final state. A direct update suits frequent actions where movement adds delay.

Prefer a correction in the existing owner. When a behavior is missing and MCP is available, search `sodium_components` by task, then request the item's `name` with the host `framework` (`react` or `solid`). Inspect its docs, dependencies and demo before proposing it. For a requested installation, follow the framework and theme instructions in the registry index. For other stacks, adapt the behavior with local primitives. The [registry index](https://sodium-ui.dev/llms.txt) also works without MCP.

## Verify and report

Rank distinct issues by their effect on task completion, frequency and scope. Include enough detail to reproduce the highest-impact issue. If the evidence supports no change, say so.

For an implemented fix, repeat the same input with the same data, viewport, theme and starting state. With MCP, save the second capture under a new name and use `sodium_compare`. Inspect a suspect intermediate frame with `sodium_frame`. For motion, try reversing mid-transition and repeat with `reduced_motion: true`. Check the final focus and accessible state. Report what improved, which conditions you verified, and any gap in the evidence.
