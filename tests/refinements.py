# /// script
# requires-python = ">=3.11"
# dependencies = ["mcp==2.3.0"]
# ///
"""Motion regressions over real Sodium MCP stdio (requires a running docs site)."""
import asyncio
import base64
import json
import sys
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

ROOT = Path(__file__).resolve().parents[2]
BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "http://127.0.0.1:5173"
WIDTH = int(sys.argv[2]) if len(sys.argv) > 2 else 1280
OUT = ROOT / "tests/results/mcp-refinements" / str(WIDTH)


def click(name, hold_ms=None):
    action = {"kind": "click", "target": {"by": "role", "role": "button", "name": name, "scope": ".stage-demo"}}
    if hold_ms is not None:
        action["hold_ms"] = hold_ms
    return action


def act(*steps):
    return {"kind": "act", "steps": [dict(ref=ref, action=action, args=list(args)) for ref, action, *args in steps]}


def sequence(*steps):
    return {"kind": "sequence", "steps": [{"action": action, "delay_ms": delay} for delay, action in steps]}


def track(report, label):
    return next(t["samples"] for t in report["elementTracks"] if t["label"] == label)


def no_ghosts(report):
    assert all(s["matchCount"] == 0 for s in track(report, "ghost")), "Outgoing visual copies must not exist"


def no_overlap(report, left, right):
    """Watch tracks only emit on changes: carry each last sample forward."""
    a, b = track(report, left), track(report, right)
    for ms in sorted({s["ms"] for s in a + b}):
        first, second = (next((s for s in reversed(samples) if s["ms"] <= ms), None) for samples in (a, b))
        if not first or not second or not first.get("rect") or not second.get("rect"):
            continue
        if min(float(first["opacity"]), float(second["opacity"])) <= 0.1:
            continue
        x, y, w, h = first["rect"]
        X, Y, W, H = second["rect"]
        assert min(x+w, X+W)-max(x, X) <= 1 or min(y+h, Y+H)-max(y, Y) <= 1, (left, right, ms, first["rect"], second["rect"])


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    params = StdioServerParameters(command="uv", args=["run", "--script", str(ROOT / "scripts/sodium-mcp/server.py")])
    async with stdio_client(params) as streams, ClientSession(*streams) as client:
        await client.initialize()

        async def call(name, args):
            response = await client.call_tool(name, args)
            data = json.loads(response.content[0].text)
            assert not response.is_error, data
            return data, response.content[1:]

        async def record(name, path, action, watches=None, reduced=False):
            await call("sodium_open", dict(url=BASE + path, width=WIDTH, height=900, reduced_motion=reduced))
            data, images = await call("sodium_capture", dict(action=action, watches=watches or {},
                region={"by": "css", "value": ".stage-demo"}, duration_ms=350, frames=12, accessibility=True))
            (OUT / f"{name}.json").write_text(json.dumps(data, indent=2))
            (OUT / f"{name}.jpg").write_bytes(base64.b64decode(images[0].data))
            assert (data.get("actionResult") or {}).get("ok", True), data["actionResult"]
            if reduced:
                # A bridge-driven disclosure has no recent physical input. Chromium
                # counts its intended reflow toward CLS even when it opens instantly.
                findings = data["findings"]
                if action["kind"] == "act" and name in {"tree", "reasoning", "collapsible", "accordion"}:
                    findings = [f for f in findings if f["issue"] != "layout-shift"]
                assert not findings, findings
            print(f"{name}: captured {len(data['recordedFrameTimesMs'])} browser frames", flush=True)
            return data

        ghost = ".stage-demo [data-sd-flip-exit]"
        sign_in = await record("sign-in", "/blocks/sign-in",
            sequence((0, click("Continue with passkey")), (160, click("Sign out"))),
            {"view": ".stage-demo [data-si-view]:not([data-sd-flip-exit] *)", "ghost": ghost})
        no_ghosts(sign_in)
        assert all(s["opacity"] == "1" for s in track(sign_in, "view") if s.get("rect"))

        keys = await record("api-keys", "/blocks/api-keys",
            sequence((0, act(("Key name", "setValue", "UI demo key"))), (60, click("Create key")), (400, click("Done"))),
            {"new": ".stage-demo [data-ak-item='key:new-1']", "old": ".stage-demo [data-ak-item='key:production']",
             "ghost": ghost, "reveal": ".stage-demo [data-ak-reveal]"})
        no_ghosts(keys)
        no_overlap(keys, "new", "old")
        assert track(keys, "reveal")[-1]["matchCount"] == 0

        team = await record("team-members", "/blocks/team-members",
            sequence((0, act(("Email address", "setValue", "lin@example.com"))), (60, click("Send invite"))),
            {"new": ".stage-demo [data-tm-item='invite:invite-1']", "old": ".stage-demo [data-tm-item='invite:edsger']"})
        assert any(s["matchCount"] == 1 for s in track(team, "new"))
        no_overlap(team, "new", "old")

        island = await record("dynamic-island", "/components/dynamic-island",
            sequence((0, click("Expanded")), (500, click("Idle"))),
            {"readout": ".stage-demo [data-sd-island-readout]", "actions": ".stage-demo [data-sd-island-actions]"})
        no_overlap(island, "readout", "actions")

        for label, hold_ms in (("cancel", 300), ("confirm", 1200)):
            hold = await record("hold-" + label, "/components/hold-to-confirm", click("Hold to archive", hold_ms),
                {"fill": ".stage-demo [data-sd-hold-fill]"}, reduced=True)
            assert all(s["scale"] == "none" for s in track(hold, "fill") if s.get("rect"))

        for name, route, action in (
            ("tree", "components", act(("Project files", "expand", "docs"), ("Project files", "setValue", "docs/guide.md"))),
            ("reasoning", "components", act(("Reasoning", "setOpen", True))),
            ("collapsible", "components", act(("Skip build cache", "setChecked", True))),
            ("accordion", "components", act(("Members", "open"))),
            ("scroll-scene", "blocks", act(("Chapters", "setValue", "orbit"), ("Next chapter", "press"))),
        ):
            await record(name, f"/{route}/{name}", action, reduced=True)
    print("Verified readable content, non-overlapping tracks and reduced-motion policy over Sodium MCP.")


asyncio.run(main())
