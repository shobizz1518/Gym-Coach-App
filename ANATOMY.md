# Anatomy exercise previews

Gym Coach includes the full set of 43 purchased exercise motions, with male and female rendered MP4s for each and a second viewing angle for 31 (148 silent clips total). The previous 61 exercises are preserved; 21 additional entries cover the remaining package movements without substituting one exercise variation for another. Existing Motion, Front and Back views remain available where appropriate; new anatomy-only entries include written setup, form cues and muscle maps. Forearm plank sets are recorded in seconds rather than repetitions and never contribute weighted volume or 1RM.

Mobile playback uses H.264/YUV420p, inline playback, native controls, a static JPEG poster, byte-range requests, and honors prefers-reduced-motion. The library uses lazy-loaded still thumbnails rather than preloading videos. Only rendered raster images/video belong in the repository. Purchased source rigs, FBX/GLB, texture maps, and Blender add-ons remain private; never commit or serve them. The previews show body motion and highlighted muscles, not equipment.

Run `npm test` to check all 43 exercise mappings, both model files, all alternate views and posters, fallback behavior, and timed logging.
