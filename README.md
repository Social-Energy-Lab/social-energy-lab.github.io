# Social Energy Lab: home page

The lab's public site, English and German. Plain HTML, CSS and JavaScript; the pages make no request
to any other site (the font is served from here).

| Page | Where it comes from |
|---|---|
| Home, Minecraft | `pages/` |
| Field study | `pages/field-study.html`, with the network, charts and their copy from `social-energy-education` |
| Tools | `pages/tools.html`: the dashboard first, then sensors, survey and code. Includes the team dashboard from `social-energy-education` on a made-up camp |

`layout.html` is the shared menu and footer; `static/` holds the design. Each text is written in both
languages, marked `lang="en"` and `lang="de"`. The logo's motion in `static/app.js` is ported from
`brand/render.py` in `social-energy-education`; change both.

## Build

```sh
uv run --project ../social-energy-education python build.py --out ~/.cache/social-energy-lab-site/site [--data DIR]
```

`--data` is the unpacked public data release of the academy (`site-data.zip`). Without it the field
study plays a synthetic camp and says so. **The data never enters this repo**: the build refuses to
write inside it, and the workflow fetches the release itself.

The font is [Manrope](https://fonts.google.com/specimen/Manrope), SIL Open Font License.
