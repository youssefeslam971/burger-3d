# Burger 3D landing page — state

Live: https://youssefeslam971.github.io/burger-3d/
Repo: https://github.com/youssefeslam971/burger-3d (public, Pages from main)
Local: /workspace/burger (index.html, styles.css, app.js, assets/layers/*.png, assets/vendor, assets/fonts)
Build/raw: assets/raw/ (screenshots from Gemini, not deployed, gitignored)

Deploy: git push "https://x-access-token:$TOK@github.com/youssefeslam971/burger-3d.git" master:main --force
Token was written to /tmp/ghtok (scratch, may be gone). GitHub CLI OAuth app token, scope repo.
Pages rebuild takes ~60-90s. Bump ?v=N in index.html for css/js so browsers don't cache.

Assets: 6 ingredient PNGs (chroma keyed from a Gemini 3x2 sheet) + box_open/box_closed/cup/fries.
Layers are ~336-354px wide. To improve sharpness: regenerate each ingredient full-frame in Gemini
and re-run the chroma-key script (see transcript for the python key + crop code).

Next steps:
1. Flow clips (50 credits untouched): layer drop, 360 spin, box closing. Chroma key video in a shader or pre-key with ffmpeg.
2. Regenerate layers at higher resolution.
3. Brand swap = CONFIG.brand / CONFIG.brandAr / CONFIG.items in app.js.

## v2 assets (per-item generations, native res capture)
User rejected v1 layers as "flat stickers" (sliced from a 3x2 sheet at ~340px).
New pipeline: one Gemini generation per item, prompt asks for single object on flat #0000FF,
camera 20 deg above horizon, fills ~75% frame, key light upper-left.
Capture: set-viewport 1200x900 -> execute-js replaces body with the blob img at natural size
(blob URLs 403 outside session; this grabs 1152x864 / 1344x756 natively) -> screenshot -> crop.
NOTE: if natural width > viewport width the right edge is cut; set viewport wider (1400) for 4:3-wide gens.
Done: bun_top, lettuce, tomato (tomato needs re-capture at wider viewport).
TODO: cheese, patty, bun_bottom, box_open, box_closed, fries, cup.
Then: key with assets/raw/keytest keyer + bake soft drop shadow + dark rim; tilt planes slightly in Three.js.
