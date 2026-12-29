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
