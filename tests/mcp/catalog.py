# /// script
# requires-python = ">=3.11"
# dependencies = ["mcp==2.3.0"]
# ///
"""Record canonical demos in both motion modes using real MCP tool calls.

The findings are diagnostic, not automatic design verdicts. A static demo can
legitimately have no animation; measured accordion heights are allowed in
normal motion. Review the saved filmstrips and reports before editing.
"""
import asyncio
import base64
import json
import os
import sys
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

ROOT = Path(__file__).resolve().parents[2]
BASE, manifest_file, output = sys.argv[1:]
MANIFEST = json.loads(Path(manifest_file).read_text())
OUT = Path(output)


def plan(item):
    name = item["name"]
    region = {"by": "css", "value": ".stage-demo"}
    if name == "hold-to-confirm":
        return {"kind": "click", "target": item["first"], "hold_ms": 1200}, region
    if name in ("tooltip", "hover-card"):
        return {"kind": "sequence", "steps": [
            {"action": {"kind": "hover", "target": item["first"]}},
            {"delay_ms": 950, "action": {"kind": "move", "x": 0, "y": 0}},
        ]}, None
    if item["steps"]:
        steps = item["steps"]
        if len(steps) == 1 and steps[0]["action"] == "setOpen" and steps[0].get("args") == [True]:
            return {"kind": "sequence", "steps": [
                {"action": {"kind": "act", "steps": steps}},
                {"delay_ms": 400, "action": {"kind": "key", "key": "Escape"}},
            ]}, None
        return {"kind": "act", "steps": steps}, None if item["category"] in ("Overlay", "Choice", "Navigation") else region
    if item["first"]:
        return {"kind": "hover", "target": item["first"]}, region
    return {"kind": "move", "x": 0, "y": 0}, region


async def main():
    queue = asyncio.Queue()
    for reduced in (False, True):
        for item in MANIFEST:
            queue.put_nowait((item, reduced))
    summary = []
    params = StdioServerParameters(command="uv", args=["run", "--script", os.environ.get("SODIUM_MCP_SERVER", str(ROOT.parent / "sodium-mcp" / "server.py"))])

    async def worker():
        async with stdio_client(params) as streams, ClientSession(*streams) as client:
            await client.initialize()
            while not queue.empty():
                item, reduced = queue.get_nowait()
                mode = "reduced" if reduced else "normal"
                name = item["name"]
                target = OUT / mode
                target.mkdir(parents=True, exist_ok=True)
                entry = {"name": name, "mode": mode}
                try:
                    async def call(tool, args):
                        response = await client.call_tool(tool, args)
                        data = json.loads(response.content[0].text)
                        if response.is_error:
                            raise RuntimeError(data)
                        return data, response.content[1:]

                    await call("sodium_open", {"url": BASE + item["path"], "height": 900, "width": 1280,
                                               "reduced_motion": reduced})
                    action, region = plan(item)
                    data, images = await call("sodium_capture", {"action": action, "duration_ms": 450, "frames": 7,
                                                               "region": region, "wait_for_end": True})
                    (target / f"{name}.json").write_text(json.dumps(data))
                    (target / f"{name}.jpg").write_bytes(base64.b64decode(images[0].data))
                    entry.update(ok=(data.get("actionResult") or {}).get("ok", True),
                                 action=action["kind"], frames=len(data["recordedFrameTimesMs"]),
                                 animations=len(data.get("animations", [])), findings=data["findings"])
                except Exception as error:
                    entry.update(ok=False, error=str(error))
                summary.append(entry)
                print(f"{mode}: {name}: {'ok' if entry['ok'] else 'ERROR'} ({len(entry.get('findings', []))} findings)", flush=True)

    await asyncio.gather(*(worker() for _ in range(3)))
    summary.sort(key=lambda item: (item["mode"], item["name"]))
    (OUT / "summary.json").write_text(json.dumps(summary, indent=2))
    failed = [item for item in summary if not item["ok"]]
    print(f"{len(summary)} captures, {len(failed)} errors; reports at {OUT}")
    if failed:
        raise SystemExit(1)


asyncio.run(main())
