# Hand Signals Camp (M2 Girl Guides)

Student app for the Thai scout hand signals (สัญญาณมือ): Learn, Quiz, Speed round, Leader says (projector mode) and Whistle.
Live: https://pegasus028.github.io/M2Scouts/

- `index.html` is the whole app (built by `src/build.py` from `src/body.html`, `src/app.js` and `shared/signals.js`).
- `shared/signals.js` is the single source for the 8 hand signals, the 5 whistle signals and the drawn figures.
- Read-aloud recordings: Microsoft Sonia (en-GB-SoniaNeural, -7%). Edit `tools/tts-list.json` and push; the "Record Sonia audio" workflow records the clips into `audio/` and commits them.
- Signals checked on 30 Nov 2026 against two Thai scout teaching sources; confirm against your troop's handbook.

## Class board (name sign-in and leaderboard)

- Students open the app, type a name or nickname once, and their camp points go to the class board. Quiz: 10 points first try, 5 second try. Speed round: 5 per signal. Whistle quiz: 10 per match.
- Teacher console: `leaderboard.html`. Type the teacher passcode, set the minutes, then Start Round, Stop & Show Podium, Reset. Points stop counting when the round ends; Reset clears scores and starts a new round (names are kept).
- Backend: `apps-script/Code.gs` (Google Apps Script web app, Execute as Me, access Anyone, Script Properties only, no Sheet). Its `/exec` URL goes in `config.js`. With an empty `API_URL` the app works without the board.
- Use nicknames, not full names: the board is public to anyone with the link.
- Local test: `node tools/mock.js 8790` runs the real Code.gs in Node at `/exec`.
- Rebuild `index.html` after editing `src/`: `python3 src/build.py`.
