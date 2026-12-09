# /// script
# requires-python = ">=3.11"
# dependencies = ["browser-use==1.0.9", "mcp==2.3.0", "playwright==1.65.3", "pillow==12.3.0"]
# ///
"""Sodium MCP. Run with uv run --script /absolute/path/to/server.py."""
import asyncio
import base64
import io
import json
import math
import os
import re
import time
from collections import Counter
from contextlib import asynccontextmanager
from dataclasses import dataclass
from pathlib import Path
from typing import Annotated, Literal
from urllib.parse import urlsplit

from browser_use.browser.local import LocalBrowser
from mcp.server.mcpserver import MCPServer
from mcp.types import CallToolResult, ImageContent, TextContent
from PIL import Image, ImageChops, ImageDraw
from playwright.async_api import ElementHandle, Error as BrowserError, Page, async_playwright
from pydantic import BaseModel, Field

OBSERVER = Path(__file__).with_name("observe.js").read_text()
MAX_SAVED_CAPTURES = 12
lock = asyncio.Lock()


class MouseBrowser(LocalBrowser):
    def _launch(self, binary, args):
        # Browser Use owns the profile and process. Headless hosts may have no native pointing device.
        # Blink's hover and fine-pointer enum values enable the CSS media queries for our mouse input.
        mouse = "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4"
        return super()._launch(binary, [mouse, *args])


@dataclass
class CaptureRecord:
    report: dict
    recording: list
    frames: list
    config: dict


class Session:
    owner: LocalBrowser | None = None
    page: Page | None = None

    def __init__(self):
        self.latest: CaptureRecord | None = None
        self.saved: dict[str, CaptureRecord] = {}
        self.driver = None
        self.browser = None
        self.reset_network()

    def reset_network(self):
        self.offline = False
        self.blocked: list[str] = []
        self.blocked_hits: list[str] = []
        self.blocked_count = 0

    async def connect(self):
        if self.browser and self.browser.is_connected():
            return self.browser
        await self.close()
        self.owner = MouseBrowser()
        try:
            endpoint = await asyncio.to_thread(self.owner.start, headless=True, executable_path=os.getenv("CHROME_PATH"))
            self.driver = await async_playwright().start()
            self.browser = await self.driver.chromium.connect_over_cdp(endpoint)
            return self.browser
        except BaseException:
            await self.close()
            raise

    async def close(self):
        try:
            if self.driver:
                await self.driver.stop()
        finally:
            if self.owner:
                await asyncio.to_thread(self.owner.stop)
            self.driver = self.browser = self.owner = self.page = None
            self.latest = None
            self.saved.clear()
            self.reset_network()

    def current(self) -> Page:
        if self.page is None or self.page.is_closed():
            raise ValueError("Open the development page with sodium_open first.")
        return self.page


session = Session()


@asynccontextmanager
async def lifespan(_server):
    try:
        yield {}
    finally:
        await session.close()


mcp = MCPServer(name="sodium-mcp", title="Sodium MCP", version="0.2.0", lifespan=lifespan,
                instructions="Open the development URL, then use sodium_inspect for a screenshot and layout audit. "
                "Query by role/name or bridge ref. Set up ui-sdk state with sodium_act, record inputs with sodium_capture "
                "and compare named iterations. Test error and offline states with sodium_network, read storage, URL or "
                "clipboard with sodium_evaluate, and reload with storage kept via sodium_open fresh=false.")


def result(value, image=None, *, failed=False):
    content = [TextContent(type="text", text=json.dumps(value, ensure_ascii=False, separators=(",", ":")))]
    if image:
        content.append(ImageContent(type="image", mime_type="image/jpeg", data=base64.b64encode(image).decode()))
    return CallToolResult(content=content, is_error=failed)


async def state(page):
    return await page.evaluate("() => ({url: location.href, components: window.sodiumAgent?.snapshot() ?? null})")


async def current_url(page):
    # history.replaceState and pushState change the address without a navigation event.
    try:
        return await page.evaluate("() => location.href")
    except BrowserError:
        return page.url


async def page_snapshot(page: Page, mode="full"):
    if mode == "none":
        return {"url": page.url}
    view = await state(page)
    entries = view["components"]
    if entries is None:
        tree = await page.aria_snapshot()
        if mode != "full" and len(tree) > 2400:
            prefix = tree[:2399]
            tree = (prefix.rsplit("\n", 1)[0] if "\n" in prefix else prefix) + "…"
            view["ariaTruncated"] = True
        view["ariaSnapshot"] = tree
    elif mode == "summary" or (mode == "auto" and len(entries) > 15):
        del view["components"]
        view.update(componentCount=len(entries), byKind=dict(Counter(e.get("component", "unknown") for e in entries)),
                    sample=[{k: e[k] for k in ("ref", "component", "label") if k in e} for e in entries[:8]],
                    hint="Use sodium_query for matching controls and their actions.")
    return view


async def scroll_page(page, y):
    await page.evaluate("y => window.scrollTo({top: y, behavior: 'instant'})", y)


def state_delta(before, after):
    previous = {e["ref"]: e for e in before["components"] or []}
    current = {e["ref"]: e for e in after["components"] or []}
    added, changed = [], []
    for ref, entry in current.items():
        old = previous.get(ref)
        if old is None:
            added.append(entry)
        elif old != entry:
            fields = {k: v for k, v in entry.items() if k not in old or old[k] != v}
            removed_fields = [k for k in old if k not in entry]
            if removed_fields:
                fields["removedFields"] = removed_fields
            changed.append({"ref": ref, **fields})
    delta = {"added": added, "removed": [ref for ref in previous if ref not in current], "changed": changed}
    return {k: v for k, v in delta.items() if v}


@mcp.tool()
async def sodium_open(url: str, width: Annotated[int, Field(ge=320, le=1920)] = 1280,
                      height: Annotated[int, Field(ge=240, le=1200)] = 800,
                      reduced_motion: bool = False, theme: Literal["light", "dark"] | None = None,
                      scroll_y: Annotated[int, Field(ge=0)] = 0,
                      snapshot: Literal["auto", "summary", "full", "none"] = "auto",
                      fresh: bool = True) -> CallToolResult:
    """Open an HTTP(S) page in a fresh Browser Use context. Set theme and scroll_y before inspection. Auto summarizes pages with over 15 refs.
    fresh=false keeps the current context's storage, cookies and sodium_network rules, and reloads when the URL is unchanged."""
    if urlsplit(url).scheme not in ("https", "http"):
        raise ValueError("Provide an http or https development URL.")
    async with lock:
        if not fresh:
            page = session.current()
            await page.set_viewport_size({"width": width, "height": height})
            await page.emulate_media(reduced_motion="reduce" if reduced_motion else "no-preference",
                                     **({"color_scheme": theme} if theme else {}))
            if url == await current_url(page):
                await page.reload(wait_until="load", timeout=20000)
            else:
                await page.goto(url, wait_until="load", timeout=20000)
            await apply_theme(page, theme)
            if scroll_y:
                await scroll_page(page, scroll_y)
            session.latest = None
            return result(await page_snapshot(page, snapshot))
        browser = await session.connect()
        # Clipboard access lets sodium_evaluate confirm what a copy action wrote.
        ctx = await browser.new_context(viewport={"width": width, "height": height},
                                        **({"color_scheme": theme} if theme else {}),
                                        reduced_motion="reduce" if reduced_motion else "no-preference",
                                        permissions=["clipboard-read", "clipboard-write"])
        try:
            page = await ctx.new_page()
            page.set_default_timeout(4000)
            await page.goto(url, wait_until="load", timeout=20000)
            await apply_theme(page, theme)
            if scroll_y:
                await scroll_page(page, scroll_y)
            response = await page_snapshot(page, snapshot)
        except BaseException:
            await ctx.close()
            raise
        if session.page:
            await session.page.context.close()
        session.page = page
        session.latest = None
        session.reset_network()
        return result(response)


async def apply_theme(page, theme):
    if theme:
        await page.evaluate("""theme => {
          if (document.documentElement.hasAttribute('data-theme') || window.sodiumAgent)
            document.documentElement.dataset.theme = theme
        }""", theme)


@mcp.tool()
async def sodium_network(offline: bool | None = None, block: list[Annotated[str, Field(min_length=1)]] | None = None,
                         clear: bool = False) -> CallToolResult:
    """Simulate failures for error and offline states. offline cuts the page's network; block fails requests whose
    URL matches a glob such as "**/*.json" or "**/api/**". Rules last until clear or the next fresh sodium_open.
    Call with no arguments to read the rules and the latest blocked URLs."""
    async with lock:
        page = session.current()
        ctx = page.context
        if clear:
            await ctx.unroute_all(behavior="ignoreErrors")
            await ctx.set_offline(False)
            session.reset_network()
        if offline is not None:
            await ctx.set_offline(offline)
            session.offline = offline

        async def fail(route):
            url = route.request.url
            session.blocked_count += 1
            session.blocked_hits = [*session.blocked_hits[-19:], url]
            await route.abort("failed")

        for pattern in block or []:
            if pattern not in session.blocked:
                await ctx.route(pattern, fail)
                session.blocked.append(pattern)
        return result({"offline": session.offline, "blocked": session.blocked,
                       "blockedCount": session.blocked_count, "blockedRequests": session.blocked_hits})


@mcp.tool()
async def sodium_evaluate(expression: Annotated[str, Field(min_length=1, max_length=4000)]) -> CallToolResult:
    """Read page state the screenshot can't show: run a JavaScript expression or function in the open page and return
    its JSON value, e.g. "location.search", "localStorage.getItem('theme')" or "() => navigator.clipboard.readText()".
    Promises are awaited. Drive input with sodium_capture or sodium_act so the trace records it."""
    async with lock:
        page = session.current()
        try:
            value = await page.evaluate(expression)
        except BrowserError as exc:
            return result({"error": concise_error(exc)}, failed=True)
        text = json.dumps(value, ensure_ascii=False, default=str)
        if len(text) > 20000:
            return result({"value": text[:20000], "truncated": True, "length": len(text)})
        return result({"value": value})


@mcp.tool()
async def sodium_snapshot() -> CallToolResult:
    """Read live ui-sdk components, or ariaSnapshot on plain pages. Use its roles and names for capture targets."""
    async with lock:
        return result(await page_snapshot(session.current()))


async def role_root(page: Page, scope: str | None):
    if scope is None:
        return page
    container = page.locator(f"css={scope}")
    count = await container.count()
    if count != 1:
        raise ValueError(f"Expected one CSS scope, found {count} for {scope!r}.")
    return container


async def query_accessibility(page: Page, role: str | None, name: str | None, exact: bool, offset: int, scope: str | None):
    root = await role_root(page, scope)
    cdp = await page.context.new_cdp_session(page)
    try:
        tree = await cdp.send("Accessibility.getFullAXTree")
    finally:
        await cdp.detach()

    # Chromium includes internal layout nodes. Only return pairs that the capture locator can resolve.
    pairs = set()
    rows = []
    skipped = 0
    for node in tree["nodes"]:
        if node["ignored"]:
            continue
        aria_role = node["role"]["value"]
        if aria_role == "image":
            aria_role = "img"
        if not aria_role.islower() or (role is not None and role != aria_role):
            continue
        label = node.get("name", {}).get("value", "")
        if name is not None:
            matches = label == name if exact else name.casefold() in label.casefold()
            if not matches:
                continue
        pair = (aria_role, label)
        if pair in pairs:
            continue
        pairs.add(pair)
        count = await root.get_by_role(aria_role, name=label, exact=True).count()
        if not count:
            continue
        if skipped < offset:
            skipped += 1
            continue
        if len(rows) == 50:
            return {"matches": rows, "nextOffset": offset + len(rows)}
        target = {"by": "role", "role": aria_role, "name": label} if count == 1 else None
        if target is not None and scope is not None:
            target["scope"] = scope
        rows.append({"role": aria_role, "name": label, "count": count, "target": target})
    return {"matches": rows, "nextOffset": None}


@mcp.tool()
async def sodium_query(text: str | None = None, within: str | None = None, kind: str | None = None,
                       closed: bool = False, offset: Annotated[int, Field(ge=0)] | None = None,
                       role: str | None = None, name: str | None = None, exact: bool = False,
                       scope: Annotated[str, Field(min_length=1)] | None = None) -> CallToolResult:
    """Search by ARIA role and/or accessible name. Name matches a case-insensitive substring unless exact is true.
    Scope to one container with an optional CSS selector. Unique matches include a capture target.
    Use nextOffset for the next page. On ui-sdk pages, text, kind,
    within and closed query the bridge; on plain pages text and kind are aliases for name and role."""
    async with lock:
        page = session.current()
        accessibility = role is not None or name is not None or exact or scope is not None
        if accessibility or not await page.evaluate("() => typeof window.sodiumAgent?.query === 'function'"):
            if within is not None or closed:
                return result({"error": "within and closed require a ui-sdk bridge query."}, failed=True)
            if (role is not None and kind is not None) or (name is not None and text is not None):
                return result({"error": "Specify only one of role/kind and one of name/text."}, failed=True)
            search_role = role if role is not None else kind
            search_name = name if name is not None else text
            if search_role is None and search_name is None:
                return result({"error": "Supply a role or accessible name to search."}, failed=True)
            try:
                rows = await query_accessibility(page, search_role, search_name, exact, offset or 0, scope)
            except (BrowserError, ValueError) as exc:
                return result({"error": str(exc)}, failed=True)
            return result(rows)

        query = {k: v for k, v in {"text": text, "within": within, "kind": kind, "from": offset}.items() if v is not None}
        if closed:
            query["closed"] = True
        value = await page.evaluate("q => window.sodiumAgent.query(q, {signal: AbortSignal.timeout(10000)})", query)
        return result(value, failed=isinstance(value, dict) and "error" in value)


class ValueTarget(BaseModel, extra="forbid"):
    """A unique CSS selector or a live ui-sdk ref exposed by the development page."""
    by: Literal["css", "ref"]
    value: str


class RoleTarget(BaseModel, extra="forbid"):
    """A unique element with this ARIA role and exact, case-sensitive accessible name."""
    by: Literal["role"]
    role: Annotated[str, Field(min_length=1)]
    name: str
    scope: Annotated[str, Field(min_length=1, description="Unique CSS selector for a containing element.")] | None = None


Target = Annotated[ValueTarget | RoleTarget, Field(discriminator="by")]


class Idle(BaseModel, extra="forbid"):
    kind: Literal["idle"]


class Pointer(BaseModel, extra="forbid"):
    kind: Literal["hover", "focus"]
    target: Target


class Click(BaseModel, extra="forbid"):
    kind: Literal["click"]
    target: Target
    hold_ms: Annotated[int, Field(ge=0, le=3000)] = 65


class Drag(BaseModel, extra="forbid"):
    kind: Literal["drag"]
    target: Target
    dx: int
    dy: int


class Key(BaseModel, extra="forbid"):
    kind: Literal["key"]
    key: str


class TypeText(BaseModel, extra="forbid"):
    kind: Literal["type"]
    text: Annotated[str, Field(min_length=1, max_length=500)]
    delay_ms: Annotated[int, Field(ge=0, le=100)] = 0


class Scroll(BaseModel, extra="forbid"):
    kind: Literal["scroll"]
    dy: int
    dx: int = 0
    target: Target | None = None


class Move(BaseModel, extra="forbid"):
    kind: Literal["move"]
    x: int
    y: int


class PathPoint(BaseModel, extra="forbid"):
    x: Annotated[float, Field(allow_inf_nan=False)]
    y: Annotated[float, Field(allow_inf_nan=False)]


class PointerPath(BaseModel, extra="forbid"):
    """Traverse waypoints at a timed cadence. With a target, coordinates are fractions of its initial visible bounds."""
    kind: Literal["path"]
    points: Annotated[list[PathPoint], Field(min_length=2, max_length=16)]
    duration_ms: Annotated[int, Field(ge=50, le=4000)] = 600
    target: Target | None = None


class Step(BaseModel, extra="forbid"):
    ref: str
    action: str
    args: list = Field(default_factory=list)


class Act(BaseModel, extra="forbid"):
    kind: Literal["act"]
    steps: Annotated[list[Step], Field(min_length=1, max_length=30)]


InputAction = Annotated[Idle | Pointer | Click | Drag | Key | TypeText | Scroll | Move | PointerPath | Act, Field(discriminator="kind")]


class InputStep(BaseModel, extra="forbid"):
    action: InputAction
    delay_ms: Annotated[int, Field(ge=0, le=4000)] = 0


class SequenceAction(BaseModel, extra="forbid"):
    kind: Literal["sequence"]
    steps: Annotated[list[InputStep], Field(min_length=1, max_length=12)]


Action = Annotated[Idle | Pointer | Click | Drag | Key | TypeText | Scroll | Move | PointerPath | Act | SequenceAction, Field(discriminator="kind")]


async def resolve(page: Page, target: Target) -> ElementHandle:
    if isinstance(target, RoleTarget):
        # Strict lookup pins the same element for both the recorder and the physical input.
        root = await role_root(page, target.scope)
        return await root.get_by_role(target.role, name=target.name, exact=True).element_handle()
    handle = await page.evaluate_handle("""({by, value}) => {
      if (by === 'ref') {
        if (!window.sodiumElementOf) throw Error('Expose sodiumElementOf or use a role or CSS target')
        const element = window.sodiumElementOf(value)
        if (!element?.isConnected) throw Error('No mounted element for ref ' + value)
        // ui-sdk can bind a toggle ref to the hidden form input immediately after its visible control.
        const control = element.previousElementSibling
        const role = control?.getAttribute('role')
        if ((role === 'checkbox' || role === 'switch') && control.getAttribute('data-slot') === role &&
            element.matches('input[type="checkbox"][aria-hidden="true"]') && element.dataset.slot === role + '-input')
          return control
        return element
      }
      const matches = document.querySelectorAll(value)
      if (matches.length !== 1) throw Error('Expected one CSS match, found ' + matches.length + ' for ' + value)
      return matches[0]
    }""", target.model_dump())
    return handle.as_element()


async def present(page: Page, target: Target) -> ElementHandle | None:
    """Resolve a target that may not exist yet, without waiting for it to appear."""
    if isinstance(target, RoleTarget):
        root = await role_root(page, target.scope)
        count = await root.get_by_role(target.role, name=target.name, exact=True).count()
        if count == 0:
            return None
        if count > 1:
            raise ValueError(f"Expected one {target.role} named {target.name!r}, found {count}.")
        return await resolve(page, target)
    if target.by == "css":
        count = await page.evaluate("s => document.querySelectorAll(s).length", target.value)
        if count == 0:
            return None
        if count > 1:
            raise ValueError(f"Expected one CSS match, found {count} for {target.value}")
    else:
        mounted = await page.evaluate("ref => !!window.sodiumElementOf?.(ref)?.isConnected", target.value)
        if not mounted:
            return None
    return await resolve(page, target)


BLOCKED = """el => {
  const modal = document.querySelector(':modal')
  if (!el.closest('[inert]') && (!modal || modal.contains(el))) return null
  const open = modal || [...document.querySelectorAll('[aria-modal="true"]')]
    .find(d => !d.closest('[inert]') && d.checkVisibility())
  if (!open) return 'Target is inside an inert subtree.'
  const named = (open.getAttribute('aria-labelledby') || '').split(/\\s+/)
    .map(id => id && document.getElementById(id)?.textContent?.trim()).filter(Boolean).join(' ')
  const name = open.getAttribute('aria-label') || named || open.getAttribute('data-slot') || open.localName
  return 'Target is inert behind the open modal ' + JSON.stringify(name) + '. Close it first, e.g. key Escape.'
}"""


async def ensure_reachable(target):
    # Playwright would retry an inert target until its timeout. A modal that is closing frees it quickly.
    deadline = time.monotonic() + 0.5
    while (reason := await target.evaluate(BLOCKED)) and time.monotonic() < deadline:
        await asyncio.sleep(0.05)
    if reason:
        raise ValueError(reason)


async def interact(page, action, target):
    if isinstance(action, Idle):
        return
    if isinstance(action, (Pointer, Click, Drag)):
        await ensure_reachable(target)
    if isinstance(action, Pointer):
        if action.kind == "hover":
            await target.hover()
        else:
            await target.focus()
    elif isinstance(action, Click):
        await target.click(delay=action.hold_ms)
    elif isinstance(action, Drag):
        await target.hover()
        box = await target.bounding_box()
        if box is None:
            raise ValueError("Drag target left the viewport.")
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        await page.mouse.move(x, y)
        await page.mouse.down()
        try:
            await page.mouse.move(x + action.dx, y + action.dy, steps=12)
        finally:
            await page.mouse.up()
    elif isinstance(action, Move):
        await page.mouse.move(action.x, action.y)
    elif isinstance(action, PointerPath):
        await trace_pointer_path(page, action, target)
    elif isinstance(action, Key):
        await page.keyboard.press(action.key)
    elif isinstance(action, TypeText):
        await page.keyboard.type(action.text, delay=action.delay_ms)
    elif isinstance(action, Scroll):
        if target:
            await target.hover()
        await page.mouse.wheel(action.dx, action.dy)
    else:
        return await page.evaluate("""steps => {
          if (!window.sodiumAgent) throw Error('This page has no window.sodiumAgent bridge')
          return window.sodiumAgent.act({steps}, {signal: AbortSignal.timeout(10000)})
        }""", [s.model_dump() for s in action.steps])


async def trace_pointer_path(page: Page, action: PointerPath, target: ElementHandle | None):
    points = [(p.x, p.y) for p in action.points]
    viewport = page.viewport_size
    if viewport is None:
        raise ValueError("Pointer paths require a known viewport size.")
    if target is not None:
        box = await visible_region(target)
        if (box["x"] >= viewport["width"] or box["y"] >= viewport["height"]
                or box["x"] + box["width"] <= 0 or box["y"] + box["height"] <= 0):
            await target.scroll_into_view_if_needed()
            box = await visible_region(target)
        left, top = max(0, box["x"]), max(0, box["y"])
        right = min(viewport["width"], box["x"] + box["width"])
        bottom = min(viewport["height"], box["y"] + box["height"])
        if right <= left or bottom <= top:
            raise ValueError("Pointer path target has no visible bounds.")
        points = [(left + x * (right - left), top + y * (bottom - top)) for x, y in points]
    if any(not (0 <= x < viewport["width"] and 0 <= y < viewport["height"]) for x, y in points):
        raise ValueError("All pointer path waypoints must be inside the viewport.")

    await page.mouse.move(*points[0])
    seconds = action.duration_ms / 1000
    segment_seconds = seconds / (len(points) - 1)
    ticks = max(1, math.ceil(segment_seconds * 60))
    start = time.monotonic()
    for segment, ((x0, y0), (x1, y1)) in enumerate(zip(points, points[1:])):
        for tick in range(1, ticks + 1):
            fraction = tick / ticks
            deadline = start + (segment + fraction) * segment_seconds
            await asyncio.sleep(max(0, deadline - time.monotonic()))
            await page.mouse.move(x0 + (x1 - x0) * fraction, y0 + (y1 - y0) * fraction)


async def run_sequence(page, action: SequenceAction, epoch_ms):
    results = []
    deadline = asyncio.get_running_loop().time() + 12

    async def timestamp():
        try:
            return round(await page.evaluate("() => performance.timeOrigin + performance.now()") - epoch_ms, 3)
        except BrowserError:
            return None

    for index, step in enumerate(action.steps):
        target = None
        row = {"index": index, "kind": step.action.kind, "delayMs": step.delay_ms}
        results.append(row)
        try:
            async with asyncio.timeout_at(deadline):
                await asyncio.sleep(step.delay_ms / 1000)
                row["startedMs"] = await timestamp()
                if getattr(step.action, "target", None):
                    target = await resolve(page, step.action.target)
                outcome = await interact(page, step.action, target)
            row["result"] = outcome
            row["ok"] = not (isinstance(outcome, dict) and outcome.get("ok") is False)
        except TimeoutError:
            row.update(ok=False, error="Sequence exceeded its 12 second input window.")
        except (BrowserError, ValueError) as exc:
            row.update(ok=False, error=concise_error(exc))
        finally:
            if target:
                await target.dispose()
        row["endedMs"] = await timestamp()
        if not row["ok"]:
            return {"ok": False, "steps": results, "failedStep": index}
    return {"ok": True, "steps": results}


def filmstrip(frames, pointer_trace=(), crop=None):
    cols = min(len(frames), 3)
    first = Image.open(io.BytesIO(frames[0][1]))
    width = min(first.width, 720 if len(frames) <= 5 else 384)
    height = round(width * first.height / first.width)
    sheet = Image.new("RGB", (cols * width, ((len(frames) + cols - 1) // cols) * (height + 22)), "#181818")
    draw = ImageDraw.Draw(sheet)
    cursor = None
    pointer_index = 0
    for i, (ms, raw) in enumerate(frames):
        x, y = (i % cols) * width, (i // cols) * (height + 22)
        tile = Image.open(io.BytesIO(raw))
        scale = width / tile.width
        tile = tile.resize((width, height), Image.Resampling.LANCZOS)
        sheet.paste(tile, (x, y))
        while pointer_index < len(pointer_trace) and pointer_trace[pointer_index]["ms"] <= ms:
            cursor = pointer_trace[pointer_index]
            pointer_index += 1
        if cursor and cursor["insideViewport"]:
            px = (cursor["x"] - (crop[0] if crop else 0)) * scale
            py = (cursor["y"] - (crop[1] if crop else 0)) * scale
            if 5 <= px < width - 5 and 5 <= py < height - 5:
                r = 4
                draw.ellipse((x + px - r, y + py - r, x + px + r, y + py + r), outline="white", fill="#181818", width=1)
        draw.text((x + 4, y + height + 3), f"{i}   +{ms} ms", fill="white")
    buf = io.BytesIO()
    sheet.save(buf, "JPEG", quality=85)
    return buf.getvalue()


class FrameRecorder:
    """Retains timestamped compositor frames without screenshot polling."""

    def __init__(self, cdp, epoch_ms):
        self.cdp = cdp
        self.epoch_ms = epoch_ms
        self.frames = []
        self.ready = asyncio.Event()
        self.acks = set()
        self.bytes = 0
        self.dropped = 0

    def received(self, event):
        ack = asyncio.create_task(self.cdp.send("Page.screencastFrameAck", {"sessionId": event["sessionId"]}))
        self.acks.add(ack)
        ack.add_done_callback(self.acknowledged)
        timestamp = event["metadata"].get("timestamp")
        data = base64.b64decode(event["data"])
        if timestamp is None or len(self.frames) >= 600 or self.bytes + len(data) > 64 * 1024 * 1024:
            self.dropped += 1
            return
        ms = round(timestamp * 1000 - self.epoch_ms, 3)
        self.frames.append((ms, data))
        self.bytes += len(data)
        self.ready.set()

    def acknowledged(self, task):
        self.acks.discard(task)
        if not task.cancelled():
            task.exception()

    async def start(self):
        self.cdp.on("Page.screencastFrame", self.received)
        await self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 90, "everyNthFrame": 1})
        await asyncio.wait_for(self.ready.wait(), timeout=5)

    async def stop(self):
        try:
            await self.cdp.send("Page.stopScreencast")
        finally:
            self.cdp.remove_listener("Page.screencastFrame", self.received)
            await asyncio.gather(*self.acks, return_exceptions=True)


class AccessibilityRecorder:
    """Sample Chromium's computed accessibility tree and retain state deltas."""

    roles = {
        "button", "link", "tab", "menuitem", "menuitemcheckbox", "menuitemradio",
        "checkbox", "radio", "switch", "combobox", "textbox", "searchbox",
        "listbox", "option", "dialog", "alertdialog", "slider", "spinbutton",
        "progressbar", "treeitem", "gridcell", "RootWebArea",
    }
    properties = {
        "focused", "focusable", "expanded", "selected", "checked", "pressed",
        "disabled", "busy", "invalid", "readonly", "required", "modal",
        "multiselectable", "hasPopup", "level", "valuemin", "valuemax", "valuetext",
    }

    def __init__(self, cdp, epoch_ms):
        self.cdp = cdp
        self.epoch_ms = epoch_ms
        self.previous = {}
        self.timeline = []
        self.task = None
        self.errors = []
        self.samples = 0
        self.enabled = False

    def time_ms(self):
        return round(time.time_ns() / 1_000_000 - self.epoch_ms, 3)

    async def sample(self):
        started = self.time_ms()
        try:
            tree = await self.cdp.send("Accessibility.getFullAXTree")
        except BrowserError as exc:
            if len(self.errors) < 5:
                self.errors.append({"ms": self.time_ms(), "error": str(exc)})
            return
        ended = self.time_ms()
        nodes = []
        for node in tree["nodes"]:
            if node.get("ignored"):
                continue
            role = node.get("role", {}).get("value", "")
            state = {p["name"]: p["value"]["value"] for p in node.get("properties", [])
                     if p["name"] in self.properties and "value" in p["value"]}
            if role not in self.roles and not state.get("focused") and not state.get("focusable"):
                continue
            row = {"nodeId": node["nodeId"], "role": "img" if role == "image" else role,
                   "name": str(node.get("name", {}).get("value", ""))[:240], "state": state}
            if "description" in node:
                row["description"] = str(node["description"].get("value", ""))[:240]
            if "backendDOMNodeId" in node:
                row["backendDOMNodeId"] = node["backendDOMNodeId"]
            if role in {"slider", "spinbutton", "progressbar"} and "value" in node.get("value", {}):
                row["value"] = node["value"]["value"]
            nodes.append(row)
        # Keep the focused element and any open or selected controls ahead of page chrome.
        nodes.sort(key=lambda node: (
            not bool(node["state"].get("focused")),
            not any(node["state"].get(prop) is True for prop in ("expanded", "selected", "checked", "pressed")),
        ))
        current = {row["nodeId"]: row for row in nodes[:400]}
        added = [node for key, node in current.items() if key not in self.previous]
        updated = [node for key, node in current.items() if key in self.previous and node != self.previous[key]]
        removed = [key for key in self.previous if key not in current]
        if not self.timeline or added or updated or removed:
            self.timeline.append({"ms": ended, "sampleStartMs": started, "added": added, "updated": updated,
                                  "removed": removed, "omittedNodes": max(0, len(nodes) - 400)})
        self.previous = current
        self.samples += 1

    async def start(self):
        await self.cdp.send("Accessibility.enable")
        self.enabled = True
        await self.sample()
        self.task = asyncio.create_task(self.poll())

    async def poll(self):
        while True:
            await asyncio.sleep(0.1)
            await self.sample()

    async def stop(self, final=True):
        if self.task:
            self.task.cancel()
            await asyncio.gather(self.task, return_exceptions=True)
            self.task = None
        if final and self.enabled:
            await self.sample()
        if self.enabled:
            try:
                await self.cdp.send("Accessibility.disable")
            except BrowserError as exc:
                if len(self.errors) < 5:
                    self.errors.append({"ms": self.time_ms(), "error": str(exc)})
            finally:
                self.enabled = False
        return {"source": "chromium-ax-tree", "sampleIntervalMs": 100,
                "samplesTaken": self.samples, "changes": self.timeline, "errors": self.errors}


def cropped_frames(frames, crop):
    if crop is None:
        return frames
    result = []
    for ms, raw in frames:
        with Image.open(io.BytesIO(raw)) as image:
            buf = io.BytesIO()
            image.crop(crop).save(buf, "JPEG", quality=90)
            result.append((ms, buf.getvalue()))
    return result


async def visible_region(component):
    # A scrolling or overflowing child may have a much wider layout box than the area it paints into.
    return await component.evaluate("""el => {
      const rect = el.getBoundingClientRect()
      let {left, right, top, bottom} = rect
      for (let parent = el.parentElement; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent)
        const bounds = parent.getBoundingClientRect()
        if (style.overflowX !== "visible") {
          left = Math.max(left, bounds.left)
          right = Math.min(right, bounds.right)
        }
        if (style.overflowY !== "visible") {
          top = Math.max(top, bounds.top)
          bottom = Math.min(bottom, bounds.bottom)
        }
      }
      return {x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top)}
    }""")


async def viewport_crop(page, component, padding):
    box = await visible_region(component)
    viewport = page.viewport_size
    if box is None or not box["width"] or not box["height"] or viewport is None:
        raise ValueError("Capture region must have visible bounds.")
    left = max(0, math.floor(box["x"] - padding))
    top = max(0, math.floor(box["y"] - padding))
    right = min(viewport["width"], math.ceil(box["x"] + box["width"] + padding))
    bottom = min(viewport["height"], math.ceil(box["y"] + box["height"] + padding))
    if right <= left or bottom <= top:
        raise ValueError("Capture region is outside the viewport.")
    return left, top, right, bottom


def filmstrip_indices(recording, limit):
    if limit == 1:
        return [len(recording) - 1]
    if len(recording) <= limit:
        return list(range(len(recording)))
    # Include first and last delivered frames, distributing the rest across actual elapsed time.
    start, end = recording[0][0], recording[-1][0]
    chosen = [0]
    for i in range(1, limit - 1):
        desired = start + (end - start) * i / (limit - 1)
        lo = chosen[-1] + 1
        hi = len(recording) - (limit - i) + 1
        chosen.append(min(range(lo, hi), key=lambda j: abs(recording[j][0] - desired)))
    return [*chosen, len(recording) - 1]


def visual_motion(recording):
    """Compare consecutive delivered images, including motion without CSS/WAAPI events."""
    previous = None
    changes = []
    for index, (ms, raw) in enumerate(recording):
        with Image.open(io.BytesIO(raw)) as source:
            current = source.convert("RGB")
        if previous is not None and current.size == previous.size:
            red, green, blue = ImageChops.difference(previous, current).split()
            difference = ImageChops.lighter(ImageChops.lighter(red, green), blue)
            changed = sum(difference.histogram()[13:])
            if changed >= 4:
                changes.append({"frameIndex": index, "ms": ms, "changedPixels": changed})
        previous = current
    return {"channelThreshold": 12, "minimumPixels": 4,
            "firstChangeMs": changes[0]["ms"] if changes else None,
            "lastChangeMs": changes[-1]["ms"] if changes else None,
            "changes": changes}


def motion_findings(trace, action, watch):
    findings = trace.pop("interactionFindings", [])
    if (isinstance(action, Pointer) and action.kind == "hover" and not watch
            and trace.get("maxObservedTravelPx", 0) > 1
            and not any(event["type"] == "scroll" for event in trace["events"])):
        findings.append({"issue": "Hover moved the hit target", "distancePx": trace["maxObservedTravelPx"]})
    for anim in trace.get("animations", []):
        props = set(anim["properties"])
        layout = props & {"width", "height", "top", "left", "bottom", "right", "flexBasis", "gap"}
        layout.update(p for p in props if p.startswith(("margin", "padding")))
        spatial = props & {"transform", "scale", "translate", "rotate"}
        if layout:
            findings.append({"issue": "Review animated layout properties", "target": anim["target"],
                             "ms": anim["ms"], "properties": sorted(layout)})
        if trace["reducedMotion"] and spatial:
            findings.append({"issue": "Spatial animation observed with reduced motion enabled",
                             "target": anim["target"], "ms": anim["ms"], "properties": sorted(spatial)})
    return findings


ELEMENT_FIELDS = ("element", "focusedElement", "relatedElement")
LIFECYCLE_NAMES = {"property": "properties", "animationName": "animationNames"}


def element_table(report):
    """Describe each element once and refer to it by id from events, samples and animations."""
    table = {}

    def intern(row):
        for field in ELEMENT_FIELDS:
            element = row.get(field)
            if not isinstance(element, dict):
                continue
            if element["elementId"] not in table:
                entry = {k: v for k, v in element.items() if k != "elementId" and v not in (None, [], "")}
                for relation in ("labelledBy", "describedBy"):
                    if relation in entry:
                        broken = [ref["id"] for ref in entry[relation] if not ref["exists"]]
                        entry[relation] = [ref["id"] for ref in entry[relation]]
                        if broken:
                            entry.setdefault("brokenRefs", []).extend(broken)
                table[element["elementId"]] = entry
            row[field] = element["elementId"]

    for name in ("events", "samples", "animations", "domStateChanges"):
        for row in report.get(name, []):
            intern(row)
    for track in report.get("elementTracks", []):
        for row in track["samples"]:
            intern(row)
    return table


def merged_events(events):
    """Fold per-longhand lifecycle events that fire together on one element into one row."""
    started = {(e.get("element"), e.get("property"), e.get("pseudoElement"), e["ms"])
               for e in events if e["type"] == "transitionstart"}
    rows, groups = [], {}
    for event in events:
        kind = event["type"]
        if not kind.startswith(("transition", "animation")):
            rows.append(event)
            continue
        if kind == "transitionrun" and (event.get("element"), event.get("property"),
                                        event.get("pseudoElement"), event["ms"]) in started:
            continue  # An undelayed transition runs and starts in the same instant.
        event = {k: v for k, v in event.items() if not (k == "pseudoElement" and v == "")
                 and not (k == "elapsedTimeMs" and v == 0)}
        key = (kind, event.get("element"), event["ms"], event.get("pseudoElement"), event.get("elapsedTimeMs"))
        row = groups.get(key)
        if row is None:
            groups[key] = event
            rows.append(event)
            continue
        for single, plural in LIFECYCLE_NAMES.items():
            if single in event:
                if single in row:
                    row[plural] = [row.pop(single)]
                names = row.setdefault(plural, [])
                if event[single] not in names:
                    names.append(event[single])
    return rows


def merged_animations(animations):
    """Animations started together on one element with identical timing share one progress curve."""
    rows, groups = [], {}
    for animation in animations:
        # Longhands of one transition are discovered in the same frame, a fraction of a millisecond apart.
        key = (animation.get("element"), animation["durationMs"], animation["delayMs"],
               tuple(animation["easing"]), animation["preexisting"], animation["finite"], animation.get("status"),
               tuple(event["type"] for event in animation["terminalEvents"]))
        row = next((row for row in groups.get(key, ()) if abs(row["ms"] - animation["ms"]) < 2
                    and abs((row.get("endedMs") or 0) - (animation.get("endedMs") or 0)) < 2), None)
        if row is None:
            row = dict(animation)
            groups.setdefault(key, []).append(row)
            rows.append(row)
            continue
        if "name" in row:
            row["names"] = [row.pop("name")]
        if animation["name"] not in row["names"]:
            row["names"].append(animation["name"])
        row["properties"] = [*row["properties"], *(p for p in animation["properties"] if p not in row["properties"])]
    for row in rows:
        names = row.get("names", [row.get("name")])
        # A CSS transition's name is its property. Keep properties only when they add information.
        if sorted(re.sub(r"-([a-z])", lambda m: m[1].upper(), str(n)) for n in names) == sorted(row["properties"]):
            del row["properties"]
        timing, *keyframes = row["easing"]
        row["easing"] = timing
        if keyframes := [e for e in keyframes if e != "linear"]:
            row["keyframeEasing"] = keyframes
        for flag, default in (("preexisting", False), ("finite", True)):
            if row[flag] == default:
                del row[flag]
        previous = {}
        for point in row["progress"]:
            for field in ("status", "iteration"):
                if field in previous and previous[field] == point[field]:
                    del point[field]
                else:
                    previous[field] = point[field]
        for event in row["terminalEvents"]:
            if event.get("currentTimeMs") is None:
                event.pop("currentTimeMs", None)
    return rows


def rounded(value):
    if isinstance(value, float):
        return round(value, 3)
    if isinstance(value, dict):
        return {k: rounded(v) for k, v in value.items()}
    if isinstance(value, list):
        return [rounded(v) for v in value]
    return value


def delta_samples(samples):
    """Keep the first and last samples whole and the rest as changed fields."""
    rows = []
    for i, sample in enumerate(samples):
        previous = samples[i - 1] if i else None
        if previous is None or i == len(samples) - 1 or previous.keys() != sample.keys():
            rows.append(sample)
        else:
            rows.append({k: v for k, v in sample.items() if k == "ms" or previous[k] != v})
    return rows


def tidy_act(outcome):
    """Drop empty bridge lists and keep values only for components the steps named."""
    if not isinstance(outcome, dict):
        return outcome
    if "steps" in outcome and all("kind" in step for step in outcome["steps"]):
        steps = []
        for step in outcome["steps"]:
            step = {k: v for k, v in step.items() if not (k == "delayMs" and v == 0) and not (k == "result" and v is None)}
            if "result" in step:
                step["result"] = tidy_act(step["result"])
            steps.append(step)
        return {**outcome, "steps": steps}
    outcome = {k: v for k, v in outcome.items() if v != []}
    if isinstance(outcome.get("values"), dict):
        acted = {step.get("ref") for step in outcome.get("steps", [])}
        values = {k: v for k, v in outcome["values"].items() if k.split(" ", 1)[0] in acted}
        if values:
            outcome["values"] = values
        else:
            del outcome["values"]
    return outcome


def compact_visual_motion(motion):
    changes = motion.pop("changes", [])
    motion.pop("channelThreshold", None)
    motion.pop("minimumPixels", None)
    motion["changedFrames"] = len(changes)
    if changes:
        motion["peak"] = max(changes, key=lambda change: change["changedPixels"])
    return motion


def compact_capture(report):
    report = rounded(json.loads(json.dumps(report)))
    # Per-frame timestamps and pixel counts are for scripts; sodium_frame reads any frame's time on demand.
    if "recordedFrameTimesMs" in report:
        report["recordedFrames"] = len(report.pop("recordedFrameTimesMs"))
    report.pop("frameClock", None)
    if report.get("playbackRate") == 1:
        del report["playbackRate"]
    if isinstance(report.get("visualMotion"), dict):
        report["visualMotion"] = compact_visual_motion(report["visualMotion"])
    elements = element_table(report)
    if "events" in report:
        # A tracked CSS transition already carries its timing, progress and terminal events. Keep lifecycle
        # events only for transitions no animation record covers, such as one that ran between two samples.
        covered = {(a.get("element"), a["name"]) for a in report.get("animations", [])}
        report["events"] = merged_events([e for e in report["events"] if not (
            e["type"].startswith("transition") and not e.get("pseudoElement")
            and (e.get("element"), e.get("property")) in covered)])
    if "animations" in report:
        report["animations"] = merged_animations(report["animations"])
    if "samples" in report:
        report["samples"] = delta_samples(report["samples"])
    report["actionResult"] = tidy_act(report.get("actionResult"))
    report = {key: value for key, value in report.items()
              if key in ("findings", "actionResult") or value != [] and not (key.startswith("discarded") and value == 0)}
    if elements:
        report["elements"] = elements
    return report


def concise_error(exc):
    """Keep Playwright's summary and the distinct reasons from its retry log."""
    text = str(exc)
    head, _, log = text.partition("Call log:")
    reasons = []
    for line in log.splitlines():
        line = line.strip().lstrip("-").strip()
        if re.search(r"element (is|was) |intercepts pointer events|not attached|outside of the viewport", line) \
                and line not in reasons:
            reasons.append(line)
    head = head.strip()
    return f"{head} ({'; '.join(reasons)})" if reasons else head


async def settle(page, timeout_s=2):
    """Wait for finite animations that are running now, such as a popup entrance."""
    try:
        await page.wait_for_function("""() => !document.getAnimations().some(a =>
            Number.isFinite(a.effect?.getComputedTiming().endTime) && (a.pending || a.playState === 'running'))""",
                                     timeout=timeout_s * 1000, polling=25)
        return True
    except BrowserError:
        return False


@mcp.tool()
async def sodium_act(steps: Annotated[list[Step], Field(min_length=1, max_length=30)],
                     settle_motion: bool = True,
                     snapshot: Literal["diff", "full", "none"] = "diff") -> CallToolResult:
    """Run ui-sdk bridge steps without recording, e.g. to open a dialog or pick a tab before sodium_inspect.
    Steps are {ref, action, args}; ref is a live ref, label, row text or kind. Returns the bridge result
    and stateDiff. settle_motion waits up to 2s for the resulting animations. Use sodium_capture to see motion."""
    async with lock:
        page = session.current()
        if not await page.evaluate("() => typeof window.sodiumAgent?.act === 'function'"):
            return result({"error": "This page has no window.sodiumAgent bridge. Use sodium_capture with physical input."},
                          failed=True)
        before = await state(page) if snapshot != "none" else None
        initial_url = await current_url(page)
        outcome = await page.evaluate("""steps => window.sodiumAgent.act({steps}, {signal: AbortSignal.timeout(10000)})""",
                                      [s.model_dump() for s in steps])
        report = {"actionResult": tidy_act(outcome)}
        if settle_motion and not await settle(page):
            report["unsettled"] = True
        if snapshot != "none":
            after = await state(page)
            if snapshot == "full":
                report["after"] = after
            else:
                report["componentCount"] = len(after["components"]) if after["components"] is not None else None
                report["stateDiff"] = state_delta(before, after) or None
        if (final_url := await current_url(page)) != initial_url:
            report["url"] = final_url
        return result(report, failed=isinstance(outcome, dict) and outcome.get("ok") is False)


@mcp.tool()
async def sodium_capture(action: Action, watch: str | None = None,
                         duration_ms: Annotated[int, Field(ge=100, le=4000)] = 480,
                         frames: Annotated[int, Field(ge=1, le=12)] = 7,
                         playback_rate: Annotated[float, Field(ge=0.1, le=1)] = 1,
                         region: Target | Literal["target"] | None = None,
                         padding: Annotated[int, Field(ge=0, le=240)] = 24,
                         wait_for_end: bool = True,
                         show_cursor: bool = False,
                         watches: Annotated[dict[str, str], Field(max_length=8)] | None = None,
                         accessibility: bool = False,
                         compact: bool = True, snapshot: Literal["diff", "full", "none"] = "diff",
                         save_as: Annotated[str, Field(min_length=1, max_length=80)] | None = None) -> CallToolResult:
    """Record idle motion, an input, or a timed sequence. Returns a JPEG filmstrip, findings and changed refs.
    Set region to "target" or a CSS/role/ref target to crop. watch and watches track CSS selectors.
    accessibility adds Chromium AX deltas. wait_for_end follows new finite animations for up to 4s.
    frames (1–12) samples the recording; one selects the final frame. playback_rate slows CSS motion.
    show_cursor marks the filmstrip. save_as keeps a named recording. For complete telemetry and
    both bridge snapshots, use compact=false and snapshot="full". snapshot="none" skips bridge snapshots."""
    async with lock:
        if save_as == "latest":
            return result({"error": "'latest' refers to the current recording. Choose another save_as name."}, failed=True)
        page = session.current()
        target = observer = cdp = component = recorder = None
        ax_recorder = None
        recording_stopped = False
        crop = None
        deferred = False
        stopped = False
        task = None
        try:
            if watch:
                await page.evaluate("s => document.querySelector(s) !== null", watch)
            if watches:
                try:
                    await page.evaluate("selectors => Object.values(selectors).forEach(s => document.querySelectorAll(s))", watches)
                except BrowserError as exc:
                    return result({"error": str(exc)}, failed=True)
            if getattr(action, "target", None):
                try:
                    target = await resolve(page, action.target)
                except (BrowserError, ValueError) as exc:
                    return result({"error": str(exc), "target": action.target.model_dump()}, failed=True)
                await target.scroll_into_view_if_needed()
                await page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
            if region == "target" and target is None:
                return result({"error": "region='target' requires an action with a target; specify a separate region."},
                              failed=True)
            if region is not None:
                try:
                    component = target if region == "target" else await present(page, region)
                    if component is not None:
                        if target is None:
                            await component.scroll_into_view_if_needed()
                            await page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
                        crop = await viewport_crop(page, component, padding)
                except ValueError as exc:
                    if component is target or "visible bounds" not in str(exc):
                        return result({"error": str(exc)}, failed=True)
                    await component.dispose()
                    component = None
                except BrowserError as exc:
                    return result({"error": str(exc)}, failed=True)
                # A region the action reveals, such as a toast or popup, is located once the recording ends.
                deferred = component is None
            cdp = await page.context.new_cdp_session(page)
            if playback_rate != 1:
                await cdp.send("Animation.enable")
                await cdp.send("Animation.setPlaybackRate", {"playbackRate": playback_rate})
            initial_url = await current_url(page)
            before = await state(page) if snapshot != "none" else None
            observer = await page.evaluate_handle(OBSERVER, {"target": target, "watch": watch, "watches": watches or {},
                                                           "accessibility": accessibility, "region": component,
                                                           "bridgeSnapshots": snapshot != "none"})
            epoch_ms = await observer.evaluate("stop => stop.epochMs")
            if accessibility:
                ax_recorder = AccessibilityRecorder(cdp, epoch_ms)
                await ax_recorder.start()
            recorder = FrameRecorder(cdp, epoch_ms)
            await recorder.start()
            await observer.evaluate("stop => stop.markAction()")
            start = time.monotonic()
            if isinstance(action, SequenceAction):
                task = asyncio.create_task(run_sequence(page, action, epoch_ms))
                await asyncio.gather(task, return_exceptions=True)
                start = time.monotonic()
                await asyncio.sleep(duration_ms / 1000)
            elif isinstance(action, PointerPath):
                task = asyncio.create_task(interact(page, action, target))
                await asyncio.gather(task, return_exceptions=True)
                start = time.monotonic()
                await asyncio.sleep(duration_ms / 1000)
            else:
                task = asyncio.create_task(interact(page, action, target))
                await asyncio.sleep(duration_ms / 1000)
                await asyncio.gather(task, return_exceptions=True)
            if wait_for_end:
                try:
                    while time.monotonic() - start < 4 and await observer.evaluate("stop => stop.pending()"):
                        await asyncio.sleep(0.025)
                except BrowserError:
                    pass  # A navigation may have replaced the observed document.
            await asyncio.sleep(0.05)  # Allow the last paint to reach the screencast.
            await recorder.stop()
            recording_stopped = True
            ax_timeline = await ax_recorder.stop() if ax_recorder else None
            try:
                outcome = task.result()
                failed = isinstance(outcome, dict) and outcome.get("ok") is False
            except Exception as exc:
                outcome, failed = {"error": concise_error(exc)}, True
            # A navigation destroys the old observer; keep the frames and new document state.
            try:
                telemetry = await observer.evaluate("stop => stop()")
                stopped = True
            except BrowserError as exc:
                if "context was destroyed" not in str(exc) and "navigation" not in str(exc).lower():
                    raise
                telemetry = {"note": "Navigation replaced the recorded document."}
            after = await state(page) if snapshot != "none" else None
            region_note = {}
            if deferred:
                try:
                    component = await present(page, region)
                    if component is None:
                        raise ValueError("No element matches the region after the action.")
                    crop = await viewport_crop(page, component, padding)
                    region_note["regionResolved"] = "after"
                except (BrowserError, ValueError) as exc:
                    region_note["regionUnavailable"] = concise_error(exc) if isinstance(exc, BrowserError) else str(exc)
            recording = cropped_frames(sorted(recorder.frames, key=lambda frame: frame[0]), crop)
            indices = filmstrip_indices(recording, frames)
            strip_frames = [recording[i] for i in indices]
            for event in telemetry.get("events", []):
                if event["type"].startswith(("transition", "animation")):
                    event["nearestFrameIndex"] = min(range(len(recording)), key=lambda i: abs(recording[i][0] - event["ms"]))
            for animation in telemetry.get("animations", []):
                for event in animation["terminalEvents"]:
                    event["nearestFrameIndex"] = min(range(len(recording)), key=lambda i: abs(recording[i][0] - event["ms"]))
            for event in telemetry.get("pointerTrace", []):
                event["nearestFrameIndex"] = min(range(len(recording)), key=lambda i: abs(recording[i][0] - event["ms"]))
            for track in telemetry.get("elementTracks", []):
                for point in track["samples"]:
                    point["nearestFrameIndex"] = min(range(len(recording)), key=lambda i: abs(recording[i][0] - point["ms"]))
            for event in telemetry.get("domStateChanges", []):
                event["nearestFrameIndex"] = min(range(len(recording)), key=lambda i: abs(recording[i][0] - event["ms"]))
            if ax_timeline is not None:
                for change in ax_timeline["changes"]:
                    change["nearestFrameIndex"] = min(range(len(recording)), key=lambda i: abs(recording[i][0] - change["ms"]))
                telemetry["accessibilityTimeline"] = ax_timeline
            if isinstance(action, SequenceAction) and isinstance(outcome, dict):
                for step in outcome.get("steps", []):
                    for boundary in ("started", "ended"):
                        ms = step.get(boundary + "Ms")
                        if ms is not None:
                            step[boundary + "FrameIndex"] = min(range(len(recording)), key=lambda i: abs(recording[i][0] - ms))
            unfinished = telemetry.get("unfinishedAnimations", [])
            report = {"actionResult": outcome,
                      "playbackRate": playback_rate, "frameTimesMs": [t for t, _ in strip_frames],
                      "recordedFrameTimesMs": [t for t, _ in recording], "filmstripFrameIndices": indices,
                      "discardedFrames": recorder.dropped, "frameClock": "chromium-screencast",
                      "unfinishedAnimations": unfinished,
                      "visualMotion": visual_motion(recording),
                      "findings": motion_findings(telemetry, action, watch), **telemetry}
            if crop:
                report["captureRegion"] = {"x": crop[0], "y": crop[1], "width": crop[2] - crop[0], "height": crop[3] - crop[1]}
            report.update(region_note)
            if snapshot == "full":
                report.update(before=before, after=after)
            elif snapshot == "diff":
                report["componentCount"] = len(after["components"]) if after["components"] is not None else None
                report["stateDiff"] = state_delta(before, after) or None
            if (final_url := await current_url(page)) != initial_url:
                report["url"] = final_url
            config = {"url": initial_url, "viewport": page.viewport_size, "action": action.model_dump(),
                      "region": region.model_dump() if isinstance(region, (ValueTarget, RoleTarget)) else region,
                      "captureRegion": report.get("captureRegion"), "padding": padding, "watch": watch,
                      "watches": watches or {}, "playbackRate": playback_rate, "durationMs": duration_ms,
                      "waitForEnd": wait_for_end, "accessibility": accessibility,
                      "reducedMotion": report.get("reducedMotion")}
            config["theme"] = await page.evaluate("() => matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'")
            retain_capture(save_as, CaptureRecord(report, recording, strip_frames, config))
            if compact:
                report = compact_capture(report)
            return result(report, filmstrip(strip_frames, telemetry.get("pointerTrace", []) if show_cursor else (), crop), failed=failed)
        finally:
            if task and not task.done():
                task.cancel()
                await asyncio.gather(task, return_exceptions=True)
            if recorder and not recording_stopped:
                await recorder.stop()
            if ax_recorder and ax_recorder.enabled:
                await ax_recorder.stop(final=False)
            if observer:
                try:
                    if not stopped:
                        await observer.evaluate("stop => stop()")
                except BrowserError:
                    pass  # Navigation or a closed page also removes its listeners.
                finally:
                    await observer.dispose()
            if cdp:
                try:
                    if playback_rate != 1:
                        await cdp.send("Animation.setPlaybackRate", {"playbackRate": 1})
                finally:
                    await cdp.detach()
            if target:
                await target.dispose()
            if component is not None and component is not target:
                await component.dispose()


def retain_capture(name, record):
    record.report["captureId"] = name or "latest"
    session.latest = record
    if name is not None:
        session.saved.pop(name, None)
        if len(session.saved) >= MAX_SAVED_CAPTURES:
            oldest = next(iter(session.saved))
            del session.saved[oldest]
            record.report["evictedCapture"] = oldest
        session.saved[name] = record


@mcp.tool()
async def sodium_inspect(region: Target | None = None, padding: Annotated[int, Field(ge=0, le=240)] = 24,
                         scroll_y: Annotated[int, Field(ge=0)] | None = None,
                         scroll_to: Target | None = None, audit: bool = True,
                         save_as: Annotated[str, Field(min_length=1, max_length=80)] | None = None,
                         snapshot: Literal["none", "summary", "full"] = "none") -> CallToolResult:
    """Inspect the open page in one full-resolution screenshot. Optionally scroll, crop and audit a region.
    Findings identify overflow, clipped controls, word breaks, overlaps, grid holes and scaled-down demos.
    save_as keeps the image for sodium_compare or sodium_frame."""
    async with lock:
        if save_as == "latest":
            raise ValueError("'latest' is reserved. Choose another save_as name.")
        if scroll_to is not None and scroll_y is not None:
            raise ValueError("Specify either scroll_to or scroll_y.")
        page = session.current()
        component = destination = cdp = None
        try:
            if scroll_to is not None:
                destination = await resolve(page, scroll_to)
                await destination.evaluate("el => el.scrollIntoView({block:'center', behavior:'instant'})")
            elif scroll_y is not None:
                await scroll_page(page, scroll_y)
            if region is not None:
                component = await resolve(page, region)
                if scroll_y is None and scroll_to is None:
                    await component.scroll_into_view_if_needed()
            viewport = page.viewport_size
            left, top, right, bottom = (await viewport_crop(page, component, padding) if component
                                        else (0, 0, viewport["width"], viewport["height"]))
            scroll = await page.evaluate("() => ({x: scrollX, y: scrollY})")
            report = {**await page_snapshot(page, snapshot), "viewport": viewport, "scroll": scroll}
            if audit:
                report.update(await page.evaluate(OBSERVER, {"audit": True, "region": component}))
            else:
                report.update(auditSummary={"audited": False}, findings=[])
            cdp = await page.context.new_cdp_session(page)
            shot = await cdp.send("Page.captureScreenshot", {
                "format": "jpeg", "quality": 95, "captureBeyondViewport": False,
                "clip": {"x": left + scroll["x"], "y": top + scroll["y"],
                         "width": right-left, "height": bottom-top, "scale": 1}})
            raw = base64.b64decode(shot["data"])
            if region:
                report["captureRegion"] = {"x": left, "y": top, "width": right-left, "height": bottom-top}
            config = {"url": page.url, "viewport": viewport, "scroll": scroll,
                      "region": region.model_dump() if region else None, "captureRegion": report.get("captureRegion"),
                      **await page.evaluate("""() => ({
                        theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
                        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches
                      })""")}
            still = [(0, raw)]
            retain_capture(save_as, CaptureRecord(report, still, still, config))
            return result(report, raw)
        finally:
            if cdp:
                await cdp.detach()
            if destination:
                await destination.dispose()
            if component:
                await component.dispose()


def capture_by_name(name):
    capture = session.latest if name == "latest" else session.saved.get(name)
    if capture is None:
        raise ValueError(f"Capture {name!r} is unavailable. Saved captures: {list(session.saved)}")
    return capture


def capture_measurements(capture):
    report = capture.report
    start = report.get("actionStartedMs")
    changed = [point["ms"] - start for point in report.get("visualMotion", {}).get("changes", [])
               if start is not None and point["ms"] >= start]
    animations = [a for a in report.get("animations", []) if not a["preexisting"]]
    return {
        "firstVisualChangeAfterInputMs": round(changed[0], 3) if changed else None,
        "lastVisualChangeAfterInputMs": round(changed[-1], 3) if changed else None,
        "changedFramesAfterInput": len(changed),
        "recordedFrames": len(capture.recording),
        "discardedFrames": report.get("discardedFrames", 0),
        "maxObservedTravelPx": report.get("maxObservedTravelPx"),
        "animationsStarted": len(animations),
        "animationsFinished": sum(any(e["type"] == "finish" for e in a["terminalEvents"]) for a in animations),
        "animationsCancelled": sum(any(e["type"] == "cancel" for e in a["terminalEvents"]) for a in animations),
        "unfinishedAnimations": len(report.get("unfinishedAnimations", [])),
        "discardedAnimations": report.get("discardedAnimations", 0),
    }


def track_measurements(capture):
    measurements = {}
    for track in capture.report.get("elementTracks", []):
        points = track["samples"]
        rectangles = [point["rect"] for point in points if point.get("rect") is not None]
        opacities = [float(point["opacity"]) for point in points if point.get("opacity") is not None]
        fields = ("opacity", "transform", "filter", "backdropFilter", "clipPath", "borderRadius", "visibility")
        measurements[track["label"]] = {
            "selector": track["selector"],
            "presentSamples": len(rectangles),
            "missingSamples": sum(point["matchCount"] == 0 for point in points),
            "ambiguousSamples": sum(point["matchCount"] > 1 for point in points),
            "rectMin": [min(rect[i] for rect in rectangles) for i in range(4)] if rectangles else None,
            "rectMax": [max(rect[i] for rect in rectangles) for i in range(4)] if rectangles else None,
            "opacityRange": [min(opacities), max(opacities)] if opacities else None,
            "distinctValues": {field: len({point[field] for point in points if field in point}) for field in fields},
            "discardedSamples": track["discardedSamples"],
        }
    return measurements


def accessibility_measurements(capture):
    timeline = capture.report.get("accessibilityTimeline")
    if timeline is None:
        return None
    nodes = {}
    focus_changes = []
    previous_focus = None
    seen_dialogs = {}
    start = capture.report.get("actionStartedMs")
    for change in timeline["changes"]:
        for node_id in change["removed"]:
            nodes.pop(node_id, None)
        for node in change["added"] + change["updated"]:
            nodes[node["nodeId"]] = node
            if node["role"] in {"dialog", "alertdialog"}:
                seen_dialogs[node["nodeId"]] = {"role": node["role"], "name": node["name"]}
        focused = [node for node in nodes.values() if node["state"].get("focused")]
        controls = [node for node in focused if node["role"] != "RootWebArea"] or focused
        focus = [{"role": node["role"], "name": node["name"]} for node in controls]
        if focus != previous_focus:
            focus_changes.append({"ms": round(change["ms"] - start, 3) if start is not None else change["ms"],
                                  "focused": focus})
            previous_focus = focus
    return {"focusChanges": focus_changes, "dialogsObserved": list(seen_dialogs.values()),
            "samplesTaken": timeline["samplesTaken"], "errors": timeline["errors"]}


def comparison_image(baseline, candidate, count, at_ms=None):
    # Compare by elapsed time from input dispatch, retaining the actual times of matched frames.
    captures = (baseline, candidate)
    times = []
    for capture in captures:
        start = capture.report.get("actionStartedMs")
        if start is None:
            start = capture.recording[0][0]
        times.append([ms - start for ms, _ in capture.recording])
    end = max(0, *(values[-1] for values in times))
    requested = at_ms if at_ms is not None else [
        min(values[0] for values in times), *[end * i / (count - 2) for i in range(count - 1)]
    ]
    if at_ms is None and all(len(values) == 1 for values in times):
        requested = [0]
    width = 384
    sizes = [Image.open(io.BytesIO(capture.recording[0][1])).size for capture in captures]
    height = min(420, max(round(width * h / w) for w, h in sizes))
    row_height = height + 24
    sheet = Image.new("RGB", (width * 2, 24 + row_height * len(requested)), "#181818")
    draw = ImageDraw.Draw(sheet)
    draw.text((8, 6), "Baseline", fill="white")
    draw.text((width + 8, 6), "Candidate", fill="white")
    pairs = []
    for row, requested_ms in enumerate(requested):
        pair = {"requestedMs": round(requested_ms, 3)}
        for column, (label, capture, values) in enumerate(zip(("baseline", "candidate"), captures, times)):
            index = min(range(len(values)), key=lambda i: abs(values[i] - requested_ms))
            pair[label] = {"frameIndex": index, "elapsedMs": round(values[index], 3),
                           "outsideRange": not values[0] <= requested_ms <= values[-1]}
            with Image.open(io.BytesIO(capture.recording[index][1])) as source:
                tile = source.copy()
            tile.thumbnail((width, height), Image.Resampling.LANCZOS)
            x, y = column * width, 24 + row * row_height
            sheet.paste(tile, (x + (width - tile.width) // 2, y + (height - tile.height) // 2))
            label_text = f"Frame {index}   {values[index]:+.1f} ms"
            if pair[label]["outsideRange"]:
                label_text += " (nearest boundary)"
            draw.text((x + 8, y + height + 4), label_text, fill="white")
        pairs.append(pair)
    buf = io.BytesIO()
    sheet.save(buf, "JPEG", quality=85)
    return buf.getvalue(), pairs


@mcp.tool()
async def sodium_compare(baseline: str, candidate: str = "latest",
                         frames: Annotated[int, Field(ge=3, le=8)] = 6,
                         at_ms: Annotated[list[Annotated[float, Field(allow_inf_nan=False)]], Field(min_length=1, max_length=8)] | None = None) -> CallToolResult:
    """Compare two retained captures by elapsed input time. Returns paired filmstrips, measurements,
    per-watch geometry ranges and explicit configuration differences. Use names from capture save_as.
    at_ms optionally selects specific elapsed times instead of evenly spaced pairs."""
    async with lock:
        before, after = capture_by_name(baseline), capture_by_name(candidate)
        measurements = capture_measurements(before)
        candidate_measurements = capture_measurements(after)
        metrics = {}
        for key, a in measurements.items():
            b = candidate_measurements[key]
            metrics[key] = {"baseline": a, "candidate": b,
                            "delta": round(b - a, 3) if isinstance(a, (int, float)) and isinstance(b, (int, float)) else None}
        differences = {key: {"baseline": value, "candidate": after.config.get(key)}
                       for key in sorted(before.config.keys() | after.config.keys())
                       if (value := before.config.get(key)) != after.config.get(key)}
        image, pairs = comparison_image(before, after, frames, at_ms)
        report = {"baseline": baseline, "candidate": candidate, "configurationDifferences": differences,
                  "measurements": metrics, "baselineElements": track_measurements(before),
                  "candidateElements": track_measurements(after), "framePairs": pairs,
                  "baselineAccessibility": accessibility_measurements(before),
                  "candidateAccessibility": accessibility_measurements(after),
                  "alignment": "elapsed time from input dispatch", "savedCaptures": list(session.saved)}
        return result(report, image)


@mcp.tool()
async def sodium_frame(index: Annotated[int, Field(ge=-120)] = -1, source: Literal["filmstrip", "recording"] = "filmstrip",
                       capture: str = "latest", capture_id: str | None = None) -> CallToolResult:
    """Inspect a full-resolution JPEG by index (-1 is last) from latest or a named capture_id."""
    async with lock:
        if capture_id is not None:
            if capture != "latest" and capture != capture_id:
                raise ValueError("Specify one capture name.")
            capture = capture_id
        stored = capture_by_name(capture)
        frames = stored.recording if source == "recording" else stored.frames
        if not -len(frames) <= index < len(frames):
            raise ValueError(f"Frame {index} unavailable. The current {source} contains {len(frames)} frames.")
        index %= len(frames)
        ms, raw = frames[index]
        return result({"index": index, "ms": ms, "capture": capture}, raw)


if __name__ == "__main__":
    mcp.run()
