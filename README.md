# NGP Client R20 — graphics and menu update

NGP edition directed by nicholasgp. Original upstream attribution and license notices are retained in THIRD-PARTY-NOTICES.txt, linked from the launcher.

Settings and music controls hide during play. JS uses native world/screen transitions; WASM uses native mouse-grab state and pointer lock, so other unlocked screens can also show them. Alt+P and Alt+M only work when controls are available. Potato/Balanced use native saved graphics options at startup with normal pixel ratio; Normal restores backed-up affected options. Settings changes require restart. Cinematic is optional real GLSL screen-space post-processing, not world-lighting shaders; it can reduce FPS and is disabled on Potato. Multiplayer skin assets unchanged; credits-only skin has the same face and outfit on both sides in case the model rotates. JS also uses a dedicated credits model.

Old generated themes replaced with original game screenshot backgrounds, a minimalist grid and vanilla panorama. WASM theme slots remain fixed. All 99 songs and 189 splashes retained. NicholasSMP uses current server address. Existing worlds DB and namespace unchanged.

Deploy full tree. Only distribute recordings with permission. Actual FPS, world gameplay and credits rendering require in-game testing.

R20 repair: replaced embedded eagtek startup art in both engines, corrected mislabeled crash header, lengthened creator credits to prevent negative scrolling, removed five aux splashes (184 remaining).

## R20 dock update
Graphics is directly above Music; the two panels are mutually exclusive and hidden before the game canvas exists. Wispcraft is not included.
