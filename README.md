# Hand Signals Camp (M2 Girl Guides)

Student app for the Thai scout hand signals (สัญญาณมือ): Learn, Quiz, Speed round, Leader says (projector mode) and Whistle.
Live: https://pegasus028.github.io/M2Scouts/

- `index.html` is the whole app (built by `src/build.py` from `src/body.html`, `src/app.js` and `shared/signals.js`).
- `shared/signals.js` is the single source for the 8 hand signals, the 5 whistle signals and the drawn figures.
- Read-aloud recordings: Microsoft Sonia (en-GB-SoniaNeural, -7%). Edit `tools/tts-list.json` and push; the "Record Sonia audio" workflow records the clips into `audio/` and commits them.
- Signals checked on 30 Nov 2026 against two Thai scout teaching sources; confirm against your troop's handbook.
