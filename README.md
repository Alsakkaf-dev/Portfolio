# alsakkaf.site

My portfolio: desktop software, web products, 3D-printed hardware and packaging design.

**Live:** https://alsakkaf.site

## How it is made

Plain HTML, CSS and JavaScript. No framework and no build step on the server.

| Part | Where |
|---|---|
| Page and project notes | `index.html` |
| Design | `style.css` |
| Oil finder, side sheets, motion | `script.js` |
| 3D view of the tap stand (Three.js) | `assets/js/stand.js`, source in `assets/js/src` |
| Scroll motion (GSAP) | `assets/js/motion.js` |
| The stand itself, converted from the print file | `assets/models/nfc-stand.bin` |

The 3D view loads only when it is near the screen. The page respects the reduced motion setting and can be read without JavaScript.

Fonts: Red Hat Display and Red Hat Text (OFL). Icons: Phosphor (MIT).

## Run it

```bash
python -m http.server 8000
```
