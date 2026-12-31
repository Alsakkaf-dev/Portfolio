# alsakkaf.site

My portfolio is a small Yemeni town in 3D. You enter through the gate, walk down the street, and every house is a project.

**Live:** https://alsakkaf.site

## How it is made

Plain HTML, CSS and JavaScript. Nothing runs on the server.

| Part | Where |
|---|---|
| Page and project notes | `index.html` |
| Design | `style.css` |
| The walk, oil finder, flood alarm, side sheets | `script.js` |
| The town on screen (Three.js, one mesh, own shader) | `assets/js/town.js`, source in `assets/js/src` |
| The town model and its sunlight | `assets/town` |
| Blender scripts that build the town | `town-source` |
| 3D view of the tap stand | `assets/js/stand.js`, `assets/models/nfc-stand.bin` |
| Scroll (GSAP) | `assets/js/motion.js` |

The sunlight is calculated once in Blender and saved as a picture, so the page only has to show it. The page respects the reduced motion setting, shows a still picture where 3D is not available, and can be read without JavaScript.

## Rebuild the town

```bash
cd town-source
blender -b --factory-startup --python town.py -- 4096 48 out
python light.py out ../assets/town
cp out/town.bin ../assets/town/
npx esbuild ../assets/js/src/town.js --bundle --minify --format=esm --outfile=../assets/js/town.js
```

Fonts: Alexandria on the page, Reem Kufi on the gate sign (both OFL). Icons: Phosphor (MIT).

## Run it

```bash
python -m http.server 8000
```
