"""Build the lab site: our pages, plus the academy story and the dashboard demo.

The story's code and copy, and the dashboard, come from a checkout of social-energy-education, so
each has one source. This repo holds the pages and the design.

    uv run --project ../social-energy-education python build.py --out DIR [--data DIR]

--data is the unpacked public data release (site-data.zip). Without it the story plays a synthetic
camp and says so. The dashboard demo is always synthetic. DIR must be outside any repo.
"""

import argparse
import base64
import json
import re
import shutil
import tempfile
from dataclasses import replace
from pathlib import Path

from social_energy.explorer import write_bundle
from social_energy.explorer.synthetic import synthetic_inputs, with_staff
from social_energy.paths import refuse_inside_repo
from social_energy.site.build import EXPLORER_STATIC, _course_pairs, _synthetic_spec, build_site
from social_energy.study import StudyConfig
from social_energy.synth import generate

HERE = Path(__file__).resolve().parent
PAGES = {
    "home": "",
    "field-study": "field-study/",
    "minecraft": "minecraft/",
    "tools": "tools/",
}


def page(name: str, out: Path) -> None:
    """Put a page's body in the shared layout. Its first lines are `key: value`, then a blank."""
    head, body = (HERE / "pages" / f"{name}.html").read_text(encoding="utf-8").split("\n\n", 1)
    meta = dict(line.split(": ", 1) for line in head.splitlines())
    html = (HERE / "layout.html").read_text(encoding="utf-8")
    html = html.replace("{{body}}", body)
    for key in ("title", "description", "head"):
        html = html.replace("{{" + key + "}}", meta.get(key, ""))
    html = html.replace("{{root}}", "../" if PAGES[name] else "")
    html = html.replace(f'data-page="{name}"', 'aria-current="page"')
    html = re.sub(r' data-page="[a-z-]+"', "", html)
    if "{{" in html:
        raise SystemExit(f"{name}: unfilled placeholder")
    target = out / PAGES[name] / "index.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html, encoding="utf-8")


def demo_data(out: Path, config, timezone: str) -> None:
    """A made-up camp for the dashboard: invented courses that meet, part and mix on one day."""
    names = {str(i): f"Course {c}" for i, c in enumerate("ABCD", start=1)}
    with tempfile.TemporaryDirectory(prefix="sel-camp-") as tmp:
        inp = synthetic_inputs(generate(_synthetic_spec(3), Path(tmp) / "camp"), persons=True)
    people = sorted(inp.nodes)
    courses = {p: str(i % len(names) + 1) for i, p in enumerate(people)}
    third = inp.n_bins // 3
    pairs = _course_pairs(inp, courses, (third, 2 * third), timezone, 3)
    inp = with_staff(
        replace(inp, nodes=courses, pairs=pairs.cast(inp.pairs.schema)), frozenset(people[-3:])
    )
    config = replace(config, courses=names, notes=[], shade=[])
    write_bundle(inp, out, config, timezone=timezone, mode="synthetic", seed=3)


def swap(path: Path, old: str, new: str) -> None:
    text = path.read_text(encoding="utf-8")
    if text.count(old) != 1:
        raise SystemExit(f"{path.name} changed upstream: expected once: {old}")
    path.write_text(text.replace(old, new), encoding="utf-8")


SHIM = """<script>{const f=window.fetch.bind(window);let all;
window.fetch=async(u,o)=>{const m=/([^/]+[.]bin)$/.exec(u);if(!m)return f(u,o);
all??=f(u.replace(/[^/]+$/,"tables.json")).then(r=>r.json());
return new Response(Uint8Array.from(atob((await all)[m[1]]),c=>c.charCodeAt(0)))}}</script>"""


def as_preview(out: Path) -> None:
    """Make the build work where folders have no index page and .bin files are not served."""
    for folder in PAGES.values():
        f = out / folder / "index.html"
        html = f.read_text(encoding="utf-8")
        html = re.sub(
            r'href="((?:\.\./)?(?:field-study|minecraft|tools)/)(#[a-z]+)?"',
            r'href="\1index.html\2"',
            html,
        )
        html = re.sub(r'href="((?:\.\./)?)\./(#people)?"', r'href="\1index.html\2"', html)
        f.write_text(html, encoding="utf-8")
    for page_file, data in (("field-study", "data"), ("tools/demo", "bundle")):
        folder = out / page_file / data
        tables = sorted(folder.glob("*.bin"))
        packed = {t.name: base64.b64encode(t.read_bytes()).decode() for t in tables}
        (folder / "tables.json").write_text(json.dumps(packed))
        for t in tables:
            t.unlink()
        index = out / page_file / "index.html"
        index.write_text(index.read_text(encoding="utf-8").replace("<head>", "<head>" + SHIM, 1))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--data", type=Path)
    ap.add_argument("--preview", action="store_true", help="a copy for a private claude.ai link")
    args = ap.parse_args()
    if args.preview and args.data:
        raise SystemExit(
            "--preview is for made-up data only: the data release has one public route"
        )
    out = refuse_inside_repo(args.out)
    if HERE == out.resolve() or HERE in out.resolve().parents:
        raise SystemExit("--out must be outside this repo: the build holds the public data")
    study = StudyConfig.load(EXPLORER_STATIC.parents[3] / "studies" / "dsa-2026" / "study.yaml")
    config = study.explorer_config()
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(HERE / "static", out)

    # The academy story: modules, copy and validated data. Its own page and design stay behind.
    with tempfile.TemporaryDirectory(prefix="sel-") as tmp:
        story = build_site(Path(tmp) / "s", args.data, config=config, timezone=study.timezone)
        for name in ("index.html", "style.css"):
            (story / name).unlink()
        shutil.rmtree(story / "deck")
        shutil.copytree(story, out / "field-study", dirs_exist_ok=True)

        # The dashboard, on a made-up camp, in the lab's colours.
        demo = out / "tools" / "demo"
        shutil.copytree(EXPLORER_STATIC, demo)
        demo_data(demo / "bundle", config, study.timezone)
    link = '<link rel="stylesheet" href="style.css">'
    swap(demo / "index.html", link, link + '\n  <link rel="stylesheet" href="../../demo.css">')
    swap(
        demo / "views" / "network.js",
        '["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#9085e9"]',
        '["#5c86ff", "#ff6a3d", "#e14fc8", "#ffb27a", "#a98bff", "#7fd6ff"]',
    )

    for name in PAGES:
        page(name, out)
    if args.preview:
        as_preview(out)
    print(f"Built {out}" + ("" if args.data else " with a synthetic camp"))


if __name__ == "__main__":
    main()
