NGP CLIENT R20 — MUSIC UPDATE ARCHIVE

This update is already included in the main client. No separate installation
is needed for the current release. See ../../README.md for current controls.

The original update added 44 tracks to the existing 100-track library and
skipped four duplicate titles. These counts describe that update, not a live
inventory of every subsequent release.

Current player checks

Open Music from the title screen, select a track and test Replay. Pause,
resume and skip a song in both JS and WASM. Check that the game soundtrack
stays quiet while the client player is active.

Archived update procedure

For an older authorized local checkout, the included apply-update.py script
can copy the updated player and audio into the client and refresh both builds'
tracklist references. Run python docs/music-update/apply-update.py PATH from
the repository root. The script backs up previous files in ngp-music-backup.

Alt+M opens Music from the title or pause menu. Replay, repeat, shuffle,
favorites and volume are available; imported audio is session-only.

This archive is an update, not a standalone game or complete engine.
Only distribute audio you have permission to redistribute. The original
update's JavaScript syntax was checked; full in-game playback was not tested.
