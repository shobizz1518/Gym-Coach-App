# Anatomy exercise previews

Gym Coach includes mobile-friendly, rasterized anatomy animations for 22 exercises, with male and female versions for each and a second viewing angle for ten. The original Motion, Front and Back views are preserved; exercise mappings without a matching body-motion clip keep the existing Motion view.

The anatomical animation is a body-motion visualization only. It does not depict gym equipment; use the existing Motion view and form tips for equipment setup. The MP4 files are intentionally small, silent, and loopable. Only rendered pixel/video output belongs in this repository. The purchased rigs, mesh/animation source, original textures and Blender add-ons must remain in private storage—do not upload them to the repository or serve them to client browsers. The preview path supports byte-range requests for native mobile video playback.

Run `node --test tests/anatomy-preview.test.cjs` to verify exercise mappings, rendered media presence and the view-selection logic.
