# /// script
# requires-python = ">=3.11"
# dependencies = ["mcp==2.3.0", "pillow==12.3.0"]
# ///
"""Exercise the installed MCP over stdio against a running Sodium docs site."""
import asyncio
import base64
import io
import json
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


async def check_inspection(call):

    def picture(images):
        assert len(images) == 1 and images[0].mime_type == "image/jpeg"
        return Image.open(io.BytesIO(base64.b64decode(images[0].data)))

    with TemporaryDirectory() as directory:
        fixtures = Path(directory)
        fixtures.joinpath("clean.html").write_text("""<!doctype html><style>
          * {box-sizing:border-box} body {margin:0; min-height:1600px}
          main {display:grid;grid-template-columns:1fr 1fr;gap:8px}
          .wide {grid-column:span 2} .transparent {opacity:0;position:absolute;top:0}
          #swatch {margin-top:700px;width:120px;height:60px;background:white}
          @media(prefers-color-scheme:dark) {#swatch {background:#222}}
          </style><main><button class="wide">Continue</button><button>Cancel</button><button>Help</button></main>
          <div class="transparent"><button>Invisible overlap</button></div>
          <div style="position:relative;width:200px"><input aria-label="Filter" style="width:200px;height:28px;padding-right:32px">
          <button aria-label="Clear filter" style="position:absolute;right:4px;top:4px;width:20px;height:20px;padding:0">x</button></div>
          <div id="swatch"></div>""")
        fixtures.joinpath("broken.html").write_text("""<!doctype html><style>
          body {margin:0} #wide {width:110vw} #rail {width:80px;overflow:hidden}
          #rail button {width:150px} #wrap {width:48px;word-break:break-all}
          #overlap {position:relative;height:40px} #overlap button {position:absolute;top:0}
          #tiles {display:grid;grid-template-columns:repeat(3,70px);gap:4px}
          #tiny {transform:scale(.55);transform-origin:top left}
          </style><div id="wide">Wide</div><div id="rail"><button>Agent interfaces</button></div>
          <button id="wrap">Unbreakable</button><div id="overlap"><button>One</button><button>Two</button></div>
          <div id="tiles"><div>A</div><div style="grid-column:3">B</div><div>C</div></div>
          <div id="tiny"><button>Preview</button></div>""")
        fixtures.joinpath("bridge.html").write_text("""<!doctype html><button id="edit">Edit</button><script>
          let entries = Array.from({length:location.hash === "#small" ? 3 : 96}, (_,i) => ({ref:"c"+i, label:"Control "+i, component:"button",
            actions:["press","focus"], checked:false, description:"A registered control in the dense catalog fixture"}))
          window.sodiumAgent = {snapshot() {
            if (location.hash === "#no-snapshot") throw Error("unexpected bridge snapshot")
            return entries
          }}
          document.querySelector("button").onclick = () => {
            entries[0] = {ref:"c0", label:"Updated", component:"button", actions:["press","focus"], checked:null}
            entries.splice(1,1)
            entries.push({ref:"new", label:"New", component:"button"})
          }
          window.sodiumElementOf = () => document.querySelector("button")
          </script>""")
        fixtures.joinpath("data.json").write_text('{"ok": true}')
        fixtures.joinpath("net.html").write_text("""<!doctype html>
          <button onclick="history.replaceState(null, '', '?q=1')">Filter</button>""")
        fixtures.joinpath("plain.html").write_text("<button>Long named action</button>" * 400)
        fixtures.joinpath("motion.html").write_text("""<!doctype html><style>
          #content {height:260px;background:#ccc}
          ::view-transition-old(root) {animation:none}
          ::view-transition-new(root) {animation-duration:.4s}
          #later {width:120px;height:40px;background:#c00}
          </style><button onclick="setTimeout(() => spacer.style.height='180px',700)">Shift</button>
          <button onclick="setTimeout(() => later.hidden = false, 100)">Later</button>
          <h2 id="heading" onclick="setTimeout(() => content.dataset.seen = 'yes', 200)">Heading</h2>
          <div id="later" hidden>Toast</div>
          <button onclick="document.startViewTransition(() => content.textContent='Next')">Transition</button>
          <button onclick="document.querySelector('style').textContent += '::view-transition-old(root){animation:revert}'; document.startViewTransition(() => content.textContent='Back')">Crossfade</button>
          <div id="spacer"></div><div id="content">Content</div>""")

        with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=directory)) as http:
            thread = Thread(target=http.serve_forever, daemon=True)
            thread.start()
            try:
                url = f"http://127.0.0.1:{http.server_port}/"
                lean, _ = await call("sodium_open", url=url+"clean.html", width=480, height=320,
                                     theme="dark", scroll_y=500, snapshot="none")
                assert lean == {"url": url+"clean.html"}
                report, images = await call("sodium_inspect", save_as="clean")
                assert report["scroll"]["y"] == 500 and report["viewport"] == {"width":480,"height":320}
                assert picture(images).size == (480,320)
                target = {"by":"css", "value":"#swatch"}
                crop, images = await call("sodium_inspect", region=target, scroll_to=target, padding=0)
                im = picture(images)
                assert im.size == (120,60) and im.getpixel((60,30)) == (34,34,34), (im.size, im.getpixel((60,30)))
                clean, _ = await call("sodium_inspect", scroll_y=0)
                assert clean["findings"] == [] and clean["auditSummary"]["total"] == 0, clean
                await call("sodium_open", url=url+"broken.html", width=480, height=320)
                broken, _ = await call("sodium_inspect", save_as="broken")
                found = {f["issue"]: f for f in broken["findings"]}
                assert set(found) == {"horizontal-overflow","clipped-overflow","mid-word-break",
                                      "control-overlap","grid-empty-holes","scaled-down-content"}, broken
                assert found["horizontal-overflow"]["offenders"] == ["#wide"]
                assert found["grid-empty-holes"]["emptyCells"] == 3
                assert found["clipped-overflow"]["label"] == "Agent interfaces"
                compare, _ = await call("sodium_compare", baseline="clean", candidate="broken")
                assert len(compare["framePairs"]) == 1 and compare["configurationDifferences"]["theme"]

                auto, _ = await call("sodium_open", url=url+"bridge.html")
                assert auto["componentCount"] == 96 and auto["byKind"] == {"button":96} and len(auto["sample"]) == 8
                full, _ = await call("sodium_snapshot")
                assert len(json.dumps(auto)) < .2 * len(json.dumps(full))
                idle = {"action":{"kind":"idle"}, "frames":1, "duration_ms":100}
                trace, images = await call("sodium_capture", **idle)
                assert len(trace["frameTimesMs"]) == 1 and not trace["stateDiff"] and trace["componentCount"] == 96
                assert picture(images).width == 720 and trace["actionResult"] is None and trace["findings"] == []
                assert not {"before","after","events","animations","changes","elementTracks","domStateChanges",
                            "unfinishedAnimations","pointerTrace"}.intersection(trace)
                verbose, _ = await call("sodium_capture", **idle, snapshot="full", compact=False)
                assert verbose["before"] == verbose["after"] == full and verbose["elementTracks"] == []
                assert len(json.dumps(trace)) < .1 * len(json.dumps(verbose))
                edited, _ = await call("sodium_capture", action={"kind":"click","target":{"by":"css","value":"#edit"}})
                assert edited["stateDiff"] == {"changed":[{"ref":"c0","checked":None,"label":"Updated",
                                                          "removedFields":["description"]}],
                                              "removed":["c1"], "added":[{"ref":"new","label":"New","component":"button"}]}
                small, _ = await call("sodium_open", url=url+"bridge.html#small")
                assert len(small["components"]) == 3
                small_summary, _ = await call("sodium_inspect", snapshot="summary")
                assert small_summary["componentCount"] == 3
                small_full, _ = await call("sodium_inspect", snapshot="full", region={"by":"ref","value":"c0"})
                assert small_full["components"] == small["components"]
                await call("sodium_open", url=url+"bridge.html#no-snapshot", snapshot="none")
                bare, _ = await call("sodium_capture", **idle, region={"by":"ref","value":"c0"}, snapshot="none")
                assert not {"stateDiff","componentCount","before","after"}.intersection(bare)
                for i in range(12):
                    snap, _ = await call("sodium_inspect", audit=False, save_as=f"still-{i}")
                    assert snap["captureId"] == f"still-{i}" and not snap["auditSummary"]["audited"]
                assert snap["evictedCapture"] == "broken"
                await call("sodium_open", url=url+"plain.html")
                for i in range(12):
                    frame, _ = await call("sodium_frame", capture_id=f"still-{i}")
                    assert frame["index"] == 0
                cmp, _ = await call("sodium_compare", baseline="still-0", candidate="still-11")
                assert len(cmp["savedCaptures"]) == 12
                capped, _ = await call("sodium_open", url=url+"plain.html", snapshot="summary")
                assert capped["ariaTruncated"] and len(capped["ariaSnapshot"]) <= 2400
                full, _ = await call("sodium_snapshot")
                assert len(full["ariaSnapshot"]) > 2400
                await call("sodium_open", url=url+"motion.html")
                async def click(name, duration):
                    motion, _ = await call("sodium_capture", duration_ms=duration, frames=1,
                                           action={"kind":"click","target":{"by":"role","role":"button","name":name}})
                    return {f["issue"]: f for f in motion["findings"]}
                shifted = await click("Shift", 1200)
                assert shifted["layout-shift"]["score"] > .01 and shifted["slow-click-commit"]["latencyMs"] > 50, shifted
                transition = await click("Transition", 650)
                assert "view-transition-ghosting" in transition, transition
                crossfade = await click("Crossfade", 650)
                assert "view-transition-ghosting" not in crossfade, crossfade
                heading, _ = await call("sodium_capture", duration_ms=400, frames=1,
                                        action={"kind":"click","target":{"by":"css","value":"#heading"}})
                assert not heading["findings"], heading["findings"]
                later_click = {"kind":"click","target":{"by":"role","role":"button","name":"Later"}}
                revealed, images = await call("sodium_capture", action=later_click, duration_ms=400, frames=1,
                                              region={"by":"css","value":"#later"}, padding=0)
                assert revealed["regionResolved"] == "after", revealed
                region = revealed["captureRegion"]
                assert region["width"] == 120 and region["height"] in (40, 41) and picture(images).width == 120, region
                missing, images = await call("sodium_capture", action={"kind":"idle"}, duration_ms=100, frames=1,
                                             region={"by":"css","value":"#never"})
                assert "regionUnavailable" in missing and "captureRegion" not in missing
                assert picture(images).size[0] == 720

                await call("sodium_open", url=url+"net.html")
                fetch = "() => fetch('data.json', {cache: 'no-store'}).then(r => r.json()).then(d => d.ok ? 'loaded' : 'bad', () => 'failed')"
                assert (await call("sodium_evaluate", expression=fetch))[0] == {"value": "loaded"}
                rules, _ = await call("sodium_network", block=["**/data.json"])
                assert rules == {"offline": False, "blocked": ["**/data.json"], "blockedCount": 0, "blockedRequests": []}
                assert (await call("sodium_evaluate", expression=fetch))[0]["value"] == "failed"
                rules, _ = await call("sodium_network")
                assert rules["blockedCount"] == 1 and rules["blockedRequests"][0].endswith("/data.json")
                await call("sodium_evaluate", expression="localStorage.setItem('kept', 'yes')")
                await call("sodium_open", url=url+"net.html", fresh=False, snapshot="none")
                assert (await call("sodium_evaluate", expression="localStorage.getItem('kept')"))[0]["value"] == "yes"
                assert (await call("sodium_evaluate", expression=fetch))[0]["value"] == "failed"
                rules, _ = await call("sodium_network", clear=True, offline=True)
                assert rules["offline"] and rules["blocked"] == []
                assert (await call("sodium_evaluate", expression=fetch))[0]["value"] == "failed"
                await call("sodium_network", clear=True)
                assert (await call("sodium_evaluate", expression=fetch))[0]["value"] == "loaded"
                await call("sodium_evaluate", expression="() => navigator.clipboard.writeText('copied text')")
                clip, _ = await call("sodium_evaluate", expression="() => navigator.clipboard.readText()")
                assert clip["value"] == "copied text", clip
                filtered, _ = await call("sodium_capture", duration_ms=150, frames=1,
                                         action={"kind":"click","target":{"by":"role","role":"button","name":"Filter"}})
                assert filtered["url"].endswith("net.html?q=1"), filtered
                await call("sodium_network", block=["**/data.json"])
                await call("sodium_open", url=url+"net.html", snapshot="none")
                assert (await call("sodium_evaluate", expression="localStorage.getItem('kept')"))[0]["value"] is None
                assert (await call("sodium_network"))[0]["blocked"] == []
            finally:
                http.shutdown()
                thread.join()


async def check(base):
    params = StdioServerParameters(command="uv", args=["run", "--script", str(ROOT / "server.py")])
    async with stdio_client(params) as streams, ClientSession(*streams) as client:
        info = await client.initialize()
        assert info.server_info.name == "sodium-mcp"
        assert {t.name for t in (await client.list_tools()).tools} == {
            "sodium_open", "sodium_inspect", "sodium_snapshot", "sodium_query", "sodium_capture", "sodium_act", "sodium_frame",
            "sodium_compare", "sodium_network", "sodium_evaluate"}

        async def call(tool_name, **kwargs):
            response = await client.call_tool(tool_name, kwargs)
            assert not response.is_error, response.content[0].text
            return json.loads(response.content[0].text), response.content[1:]

        async def capture(action, **kwargs):
            report, images = await call("sodium_capture", action=action, frames=5, **kwargs)
            assert len(images) == 1 and images[0].mime_type == "image/jpeg"
            assert 1 <= len(report["frameTimesMs"]) <= 5
            assert report["frameTimesMs"] == sorted(report["frameTimesMs"])
            if kwargs.get("compact", True):
                recorded = report["recordedFrames"]
                assert not {"recordedFrameTimesMs", "frameClock"}.intersection(report)
            else:
                times = report["recordedFrameTimesMs"]
                assert times == sorted(times) and report["frameClock"] == "chromium-screencast"
                assert report["frameTimesMs"] == [times[i] for i in report["filmstripFrameIndices"]]
                recorded = len(times)
            assert all(0 <= i < recorded for i in report["filmstripFrameIndices"])
            assert report["filmstripFrameIndices"][-1] == recorded - 1
            return report

        await check_inspection(call)

        url = base.rstrip("/") + "/components/button"
        await call("sodium_open", url=url)
        entries, _ = await call("sodium_query", text="Save changes")
        ref = next(e["ref"] for e in entries if e.get("label") == "Save changes" and not e.get("offPage"))
        physical, _ = await call("sodium_query", role="button", name="Save changes", exact=True)
        assert physical["matches"][0]["name"] == "Save changes"
        target = {"by": "ref", "value": ref}
        hover = await capture({"kind": "hover", "target": target}, playback_rate=0.25, region="target")
        assert any(e["type"] == "pointerover" for e in hover["events"]), hover["events"]
        assert hover["animations"], hover
        crop = hover["captureRegion"]
        assert crop["width"] < 500 and crop["height"] < 200
        _, cropped = await call("sodium_frame", index=2)
        assert Image.open(io.BytesIO(base64.b64decode(cropped[0].data))).size == (crop["width"], crop["height"])
        click = await capture({"kind": "click", "target": target}, duration_ms=250)
        assert any(e["type"] == "click" for e in click["events"])
        assert any(e.get("pending") for e in click["stateDiff"]["changed"]), click["stateDiff"]
        frame, images = await call("sodium_frame", index=2)
        assert frame["ms"] == click["frameTimesMs"][2]
        assert base64.b64decode(images[0].data).startswith(b'\xff\xd8')
        scroll = await capture({"kind": "scroll", "dy": 380})
        assert any(e["type"] == "scroll" for e in scroll["events"]), scroll["events"]

        await call("sodium_open", url=base.rstrip("/") + "/components/popover")
        await capture({"kind": "act", "steps": [{"ref": "Share", "action": "setOpen", "args": [True]}]})
        closing = await capture({"kind": "key", "key": "Escape"}, duration_ms=100,
                                watch='[data-slot="popover-content"]')
        exits = [a for a in closing["animations"] if a["target"] == "popover-content"]
        assert exits and all(a["terminalEvents"] for a in exits), exits
        assert all(e["nearestFrameIndex"] < closing["recordedFrames"]
                   for a in exits for e in a["terminalEvents"])

        await call("sodium_open", url=base.rstrip("/") + "/components/dialog")
        dialog_action = {"kind": "sequence", "steps": [
            {"action": {"kind": "click", "target": {"by": "role", "role": "button",
                                                    "name": "Rename project", "scope": ".stage-demo"}}},
            {"action": {"kind": "focus", "target": {"by": "role", "role": "textbox", "name": "New name"}}, "delay_ms": 300},
            {"action": {"kind": "key", "key": "Control+a"}},
            {"action": {"kind": "type", "text": "Atlas", "delay_ms": 25}},
            {"action": {"kind": "key", "key": "Escape"}, "delay_ms": 100},
        ]}
        dialog_watches = {"panel": '[data-slot="dialog-content"]', "backdrop": '[data-slot="dialog-backdrop"]'}
        edited = await capture(dialog_action, watch='[data-slot="dialog-content"]',
                               watches=dialog_watches, accessibility=True, save_as="dialog-normal")
        inputs = edited["actionResult"]["steps"]
        assert len(inputs) == 5 and all(step["ok"] for step in inputs)
        assert all(step["startedMs"] <= step["endedMs"] for step in inputs)
        assert all(step["startedFrameIndex"] <= step["endedFrameIndex"] for step in inputs)
        assert any(change["value"] == "Atlas" for change in edited["changes"])
        assert edited["samples"][-1]["focus"] == "dialog-trigger"
        tracks = {t["label"]: t["samples"] for t in edited["elementTracks"]}
        assert set(tracks) == {"panel", "backdrop"}
        assert tracks["panel"][0]["matchCount"] == 0 and tracks["panel"][-1]["matchCount"] == 0
        assert any(point.get("filter") is not None and point.get("borderRadius") for point in tracks["panel"])
        assert any(edited["elements"][e["element"]].get("slot") == "dialog-trigger" for e in edited["domStateChanges"])
        timeline = edited["accessibilityTimeline"]
        assert timeline["samplesTaken"] >= 2 and not timeline["errors"]
        assert any(node["role"] == "dialog" for sample in timeline["changes"] for node in sample["added"])
        assert any(node["name"] == "New name" and node["state"].get("focused")
                   for sample in timeline["changes"] for node in sample["added"] + sample["updated"])
        await call("sodium_open", url=base.rstrip("/") + "/components/dialog", reduced_motion=True)
        reduced = await capture(dialog_action, watches=dialog_watches, accessibility=True, save_as="dialog-reduced")
        comparison, images = await call("sodium_compare", baseline="dialog-normal", candidate="dialog-reduced")
        assert comparison["configurationDifferences"]["reducedMotion"] == {"baseline": False, "candidate": True}
        assert comparison["baselineElements"]["panel"]["presentSamples"] > 0
        assert comparison["candidateElements"]["panel"]["presentSamples"] > 0
        assert comparison["baselineAccessibility"]["focusChanges"]
        assert comparison["candidateAccessibility"]["dialogsObserved"]
        assert len(images) == 1 and len(comparison["framePairs"]) == 6
        precise, _ = await call("sodium_compare", baseline="dialog-normal", candidate="dialog-reduced",
                                at_ms=[50, 150, 250])
        assert [pair["requestedMs"] for pair in precise["framePairs"]] == [50, 150, 250]
        saved, _ = await call("sodium_frame", index=0, source="recording", capture="dialog-normal")
        assert saved["ms"] == edited["frameTimesMs"][0]
        assert reduced["captureId"] == "dialog-reduced"
        failed_sequence = await client.call_tool("sodium_capture", {"action": {"kind": "sequence", "steps": [
            {"action": {"kind": "act", "steps": [{"ref": "Rename project", "action": "setOpen", "args": [True]}]}},
            {"action": {"kind": "click", "target": {"by": "css", "value": "#missing-target"}}},
            {"action": {"kind": "key", "key": "Escape"}},
        ]}, "duration_ms": 100})
        assert failed_sequence.is_error
        partial_report = json.loads(failed_sequence.content[0].text)
        assert partial_report["actionResult"]["failedStep"] == 1 and len(partial_report["actionResult"]["steps"]) == 2
        assert any(e.get("open") for e in partial_report["stateDiff"]["changed"])

        # Bridge steps without a recording, then an inert background control fails fast with the modal's name.
        await call("sodium_open", url=base.rstrip("/") + "/components/dialog")
        opened, images = await call("sodium_act", steps=[{"ref": "Rename project", "action": "setOpen", "args": [True]}])
        assert not images and opened["actionResult"]["ok"] and "values" not in opened["actionResult"]
        assert any(e.get("label") == "New name" for e in opened["stateDiff"]["added"]), opened
        modal, _ = await call("sodium_inspect")
        assert modal["auditSummary"]["byIssue"].get("control-overlap") is None, modal["findings"]
        blocked = await client.call_tool("sodium_capture", {"action": {"kind": "click", "target": {
            "by": "role", "role": "button", "name": "Rename project", "scope": ".stage-demo"}}, "duration_ms": 100})
        message = json.loads(blocked.content[0].text)["actionResult"]["error"]
        assert blocked.is_error and message.startswith('Target is inert behind the open modal "Rename project"'), message
        bridge_click = await capture({"kind": "act", "steps": [{"ref": "Rename project", "action": "setOpen", "args": [False]}]})
        covered = {(a["element"], n) for a in bridge_click["animations"] for n in a.get("names", [a.get("name")])}
        assert covered and all(isinstance(a["element"], str) and a["element"] in bridge_click["elements"]
                               for a in bridge_click["animations"])
        assert not any(e["type"].startswith("transition") and (e["element"], p) in covered
                       for e in bridge_click.get("events", []) for p in [e.get("property"), *e.get("properties", [])])
        raw = await capture({"kind": "act", "steps": [{"ref": "Rename project", "action": "setOpen", "args": [True]}]},
                            compact=False)
        assert any(e["type"] == "transitionstart" for e in raw["events"])

        await call("sodium_open", url=base.rstrip("/") + "/components/magnetic-action")
        magnetic = {"by": "css", "value": '.stage-demo [data-slot="magnetic-action"]:first-child'}
        sweep = await capture({"kind": "sequence", "steps": [
            {"action": {"kind": "path", "target": magnetic, "duration_ms": 350,
                        "points": [{"x": .15, "y": .5}, {"x": .85, "y": .5}, {"x": .5, "y": .2}]}},
            {"action": {"kind": "move", "x": 5, "y": 5}, "delay_ms": 80},
        ]}, region=magnetic, watch='.stage-demo [data-slot="magnetic-action"]:first-child [data-sd-magnetic-surface]',
            show_cursor=True)
        pointer = [p for p in sweep["pointerTrace"] if p["type"] == "pointermove"]
        assert len(pointer) >= 12 and any(p["inRegion"] for p in pointer)
        assert pointer[-1]["x"] == pointer[-1]["y"] == 5 and not pointer[-1]["inRegion"]
        assert len({s.get("transform") for s in sweep["samples"]}) > 3
        assert not sweep.get("unfinishedAnimations") and not sweep.get("discardedPointerEvents")
        assert all(p["nearestFrameIndex"] < sweep["recordedFrames"] for p in pointer)
        absolute = await capture({"kind": "path", "points": [{"x": 20, "y": 20}, {"x": 100, "y": 60}],
                                  "duration_ms": 100}, duration_ms=100)
        positions = [p for p in absolute["pointerTrace"] if p["type"] == "pointermove"]
        assert positions[0]["x"] == 20 and positions[0]["y"] == 20
        assert positions[-1]["x"] == 100 and positions[-1]["y"] == 60

        await call("sodium_open", url=base.rstrip("/") + "/components/switch", reduced_motion=True)
        snapshot, _ = await call("sodium_snapshot")
        assert "ariaSnapshot" not in snapshot
        switch = next(e for e in snapshot["components"] if "setChecked" in e["actions"])
        value = not switch.get("checked")
        report = await capture({"kind": "act", "steps": [{"ref": switch["ref"], "action": "setChecked", "args": [value]}]})
        assert report["reducedMotion"] is True
        assert report["actionResult"]["ok"]
        assert any(e.get("ref") == switch["ref"] and e.get("checked") == value for e in report["stateDiff"]["changed"])
        failed = await client.call_tool("sodium_capture", {"action": {"kind": "act", "steps": [
            {"ref": switch["ref"], "action": "invalidAction"}]}, "frames": 3})
        assert failed.is_error
        assert json.loads(failed.content[0].text)["actionResult"]["ok"] is False
        await call("sodium_open", url=base.rstrip("/") + "/components/slider")
        drag = await capture({"kind": "drag", "target": {"by": "css", "value": ".stage-demo [data-slot=slider-thumb]"},
                              "dx": 50, "dy": 0})
        assert drag["stateDiff"]["changed"]
        keyboard = await capture({"kind": "key", "key": "ArrowLeft"})
        assert any(e["type"] == "keydown" for e in keyboard["events"])
        await call("sodium_open", url=base.rstrip("/") + "/blocks/project-board")
        label = "Complete Finalize signup flow"
        scoped, _ = await call("sodium_query", role="checkbox", name=label, scope=".stage-demo")
        scoped_target = scoped["matches"][0]["target"]
        assert scoped_target["scope"] == ".stage-demo"
        scoped_click = await capture({"kind": "click", "target": scoped_target}, region="target", snapshot="full")
        checkbox = next(e for e in scoped_click["after"]["components"] if e.get("label") == label)
        assert checkbox["checked"]
        assert any(c["ref"] == checkbox["ref"] and c["value"] is True for c in scoped_click["changes"])
        ref_click = await capture({"kind": "click", "target": {"by": "ref", "value": checkbox["ref"]}})
        assert not next(e for e in ref_click["stateDiff"]["changed"] if e["ref"] == checkbox["ref"])["checked"]
        # A deliberately moving hit target exercises the review findings independently of Sodium's styles.
        with TemporaryDirectory() as directory:
            Path(directory, "index.html").write_text("""<!doctype html><style>
              button { margin: 50px; width: 160px; height: 60px; transition: transform 300ms, width 300ms }
              @media (hover: hover) and (pointer: fine) {
                button:hover { transform: translateX(8px); width: 170px }
              }
              @keyframes ambient { from { opacity: 1 } to { opacity: .5 } }
              aside { width: 600px; animation: ambient 1s infinite alternate; }
              .clip { width: 200px; overflow: hidden; }
              </style><button aria-label="Save">✓</button>
              <div class="clip"><aside>Unrelated animation</aside></div>
              <button>Save draft</button><button hidden>Save</button>
              <span id="settings-label">Settings</span>
              <a href="#settings" aria-labelledby="settings-label"
                 onclick="document.getElementById('settings-label').textContent='Preferences'; moveMarker()">⚙</a>
              <span id="js-marker" style="display:inline-block;width:20px;height:20px;background:#181818"></span>
              <div id="editor"><button>Edit</button></div><button>Edit</button>
              <img alt="Account photo" src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=">
              <footer></footer><script>
                function moveMarker() {
                  const marker = document.getElementById('js-marker');
                  const start = performance.now();
                  function frame(now) {
                    const progress = Math.min(1, (now - start) / 240);
                    marker.style.transform = 'translateX(' + progress * 24 + 'px)';
                    if (progress < 1) requestAnimationFrame(frame);
                  }
                  requestAnimationFrame(frame);
                }
                for (let i = 1; i <= 51; i++) {
                  const link = document.createElement('a');
                  link.href = '#item-' + i;
                  link.textContent = 'Result ' + i;
                  document.querySelector('footer').appendChild(link);
                }
              </script>""")
            with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=directory)) as http:
                thread = Thread(target=http.serve_forever, daemon=True)
                thread.start()
                try:
                    opened, _ = await call("sodium_open", url=f"http://127.0.0.1:{http.server_port}", reduced_motion=True, snapshot="full")
                    initial, _ = await call("sodium_snapshot")
                    assert opened == initial and initial["components"] is None
                    tree = initial["ariaSnapshot"]
                    assert tree.count('button "Save"') == 1 and tree.count('button "Edit"') == 2
                    assert 'button "Save draft"' in tree and 'link "Settings"' in tree
                    buttons, _ = await call("sodium_query", role="button")
                    assert {r["name"]: r["count"] for r in buttons["matches"]} == {"Save": 1, "Save draft": 1, "Edit": 2}
                    assert next(r for r in buttons["matches"] if r["name"] == "Edit")["target"] is None
                    scoped, _ = await call("sodium_query", role="button", name="Edit", scope="#editor")
                    assert scoped["matches"][0]["target"]["scope"] == "#editor"
                    for bad_scope in ("button", ".missing"):
                        invalid = await client.call_tool("sodium_query", {"role": "link", "scope": bad_scope})
                        assert invalid.is_error and "Expected one CSS scope" in invalid.content[0].text
                    saves, _ = await call("sodium_query", text="sAV", kind="button")
                    assert {r["name"] for r in saves["matches"]} == {"Save", "Save draft"}
                    save, _ = await call("sodium_query", role="button", name="Save", exact=True)
                    assert len(save["matches"]) == 1
                    wrong_case, _ = await call("sodium_query", role="button", name="save", exact=True)
                    assert wrong_case["matches"] == []
                    review = await capture({"kind": "hover", "target": save["matches"][0]["target"]}, region="target", duration_ms=100)
                    assert review["componentCount"] is None
                    assert review["maxObservedTravelPx"] >= 7
                    assert {f["issue"] for f in review["findings"]} == {
                        "Hover moved the hit target", "Review animated layout properties",
                        "Spatial animation observed with reduced motion enabled"}
                    assert all(a.get("name") != "ambient" for a in review["animations"])
                    assert not any(e["type"].startswith("transition") and "transform" in [e.get("property"), *e.get("properties", [])]
                                   for e in review.get("events", [])), review["events"]
                    transition = next(a for a in review["animations"] if "transform" in [a.get("name"), *a.get("names", [])])
                    assert any(e["type"] == "finish" for e in transition["terminalEvents"]), transition
                    assert transition["status"] == "finished" and transition["endedMs"] > transition["ms"]
                    assert any(0 < p["progress"] < 1 for p in transition["progress"] if p["progress"] is not None)
                    recorded = review["recordedFrames"]
                    assert recorded > len(review["frameTimesMs"])
                    motion = review["visualMotion"]
                    assert motion["firstChangeMs"] < motion["lastChangeMs"] and "changes" not in motion
                    assert motion["changedFrames"] >= 1 and motion["peak"]["changedPixels"] > 0
                    assert all(e["nearestFrameIndex"] < recorded for e in review["events"] if "nearestFrameIndex" in e)
                    assert not review.get("unfinishedAnimations")
                    final_frame, _ = await call("sodium_frame", index=-1, source="recording")
                    assert final_frame["ms"] == review["frameTimesMs"][-1]
                    penultimate, _ = await call("sodium_frame", index=-2, source="recording")
                    assert penultimate["index"] == recorded - 2 and penultimate["ms"] < final_frame["ms"]
                    exit_capture = await capture({"kind": "move", "x": 5, "y": 5}, region=save["matches"][0]["target"])
                    assert any(e["type"] == "pointerout" for e in exit_capture["events"])
                    assert all(a.get("name") != "ambient" for a in exit_capture["animations"])
                    assert any(s.get("transform") == "none" for s in exit_capture["samples"])
                    clipped = await capture({"kind": "move", "x": 5, "y": 5},
                                            region={"by": "css", "value": "aside"}, padding=0)
                    assert clipped["captureRegion"]["width"] == 200
                    links, _ = await call("sodium_query", name="ETTIN")
                    assert len(links["matches"]) == 1
                    click = await capture({"kind": "click", "target": links["matches"][0]["target"]},
                                          region={"by": "css", "value": "#js-marker"}, padding=40)
                    assert click["url"].endswith("#settings")
                    assert not click.get("animations")
                    assert click["visualMotion"]["changedFrames"] >= 3
                    assert click["samples"][-1]["transform"] == "matrix(1, 0, 0, 1, 24, 0)"
                    updated, _ = await call("sodium_snapshot")
                    assert 'link "Preferences"' in updated["ariaSnapshot"] and 'link "Settings"' not in updated["ariaSnapshot"]
                    stale, _ = await call("sodium_query", name="Settings")
                    assert stale == {"matches": [], "nextOffset": None}
                    photo, _ = await call("sodium_query", role="img", name="Account photo")
                    assert photo["matches"][0]["target"] == {"by": "role", "role": "img", "name": "Account photo"}
                    first, _ = await call("sodium_query", name="Result ")
                    assert len(first["matches"]) == 50 and first["nextOffset"] == 50
                    last, _ = await call("sodium_query", name="Result ", offset=first["nextOffset"])
                    assert len(last["matches"]) == 1 and last["nextOffset"] is None
                    assert last["matches"][0]["name"] not in {r["name"] for r in first["matches"]}
                    for name, reason in (("Edit", "strict mode violation"), ("Missing", "Timeout")):
                        failed = await client.call_tool("sodium_capture", {"action": {
                            "kind": "click", "target": {"by": "role", "role": "button", "name": name}}})
                        assert failed.is_error
                        error = json.loads(failed.content[0].text)
                        assert error["target"]["name"] == name and reason in error["error"], error
                finally:
                    http.shutdown()
                    thread.join()
        print("Verified all ten MCP tools, compact state diffs, network rules, layout audits, motion findings, and named captures over stdio.")


asyncio.run(check(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173"))
