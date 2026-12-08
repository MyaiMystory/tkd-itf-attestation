# Atlas illustrations

`body.png` (front view) and `stances/*.png` (full-height athlete in each stance) are FLUX 1.1 pro illustrations in the same
style as the hand/foot art, made from a text description of the owner's reference athlete and dobok (`tkd-atlas/gen_v2.py` on the Mac,
2–4 seeds per item, the closest match to the Encyclopedia picked). X-stance (Kyocha) and rear foot stance (Dwitbal) did not render
correctly after two rounds, so those two show only the footprint diagram. The white-background cutout can leave holes in white
cloth, so the figures are always shown on a white plate (`StanceFigure`, `BodyArt`).

## Hand and foot illustrations (current)

`hand`, `fist-front`, `fist-side`, `forearm`, `sole`, `foot-top`, `heel` (`assets/atlas/*.png`) are ink-and-colour
illustrations generated with FLUX 1.1 pro on Replicate (two variants per view; the best one was picked by
checking finger and toe count). Generation runs on the owner's Mac (`tkd-atlas/gen.py`; the token stays in a local `.env`,
the cloud sandbox cannot reach Replicate). Post-processing in `flux_cut.py`: white background flood-filled to
transparent (seeded only from the image borders, so white sleeves and trousers stay), cropped, max 640 px,
quantized to 256 colours. Highlight zones are image-pixel shapes in `ILL_TOOL`, `src/components/art.tsx`.

## Older toon renders (kept for reference)

The steps below produced the previous toon-shaded renders of the app's 3D athlete (`src/components/athlete`).

1. Bundle the renderer: `esbuild render_entry.ts --bundle --outfile=out.js` (with `NODE_PATH` pointing at the app's node_modules),
   next to an `index.html` that loads `out.js`.
2. Render a view: `node render_shot.js "pose=bind&palm=R&flip=-1&fwd=0.075&dist=1.55&w=1000&h=1150&hl=1.6&amb=1.2&nocloth=1&v=palm"`
   (modes: `palm=`, `fist=`, `foot=` with `view=sole|top|outer`). It saves a transparent PNG plus projected bone marks.
3. Stylise: `python3 toon.py in.png out.png` (needs opencv-python-headless), then crop to the alpha box.
