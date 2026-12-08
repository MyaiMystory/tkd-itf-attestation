# Atlas illustrations

Hand and foot pictures in `assets/atlas/*.png` are toon-shaded renders of the app's 3D athlete
(`src/components/athlete`). `body.jpg` is the reference athlete photo, used as is.

1. Bundle the renderer: `esbuild render_entry.ts --bundle --outfile=out.js` (with `NODE_PATH` pointing at the app's node_modules),
   next to an `index.html` that loads `out.js`.
2. Render a view: `node render_shot.js "pose=bind&palm=R&flip=-1&fwd=0.075&dist=1.55&w=1000&h=1150&hl=1.6&amb=1.2&nocloth=1&v=palm"`
   (modes: `palm=`, `fist=`, `foot=` with `view=sole|top|outer`). It saves a transparent PNG plus projected bone marks.
3. Stylise: `python3 toon.py in.png out.png` (needs opencv-python-headless), then crop to the alpha box.
