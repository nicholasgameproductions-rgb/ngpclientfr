This update is already applied in this repository. To apply it to another
checkout, run python docs/music-update/apply-update.py PATH from this checkout.

NGP CLIENT R20 / MUSIC UPDATE

44 new songs from musiccc.zip + 100 existing tracks = 144 tracks.
Four existing titles were skipped to avoid duplicate songs.

INSTALL INTO YOUR LOCAL CLIENT COPY
1. Extract this ZIP.
2. Run: python apply-update.py "C:\path\to\ngpclientfr"
   This copies the new player and audio into the existing client, updates the
   tracklist manifest and refreshes the music script version in both builds.
   The previous files are backed up in ngp-music-backup.

Alternatively, merge music.js and the music folder into the root of your
existing client. The new player automatically merges the extra playlist with
both builds' existing inline playlist. Clear the browser cache if necessary.

Controls: Alt+M opens music from the menu; the Settings Music button also works.
Replay restarts the current song immediately. Repeat cycles all / one / off.
Favorites, volume, repeat and shuffle settings persist in local storage.
The new player keeps existing menu/fullscreen/controller integration and
Minecraft music ducking. Imported audio is session-only, as before.

This ZIP is a client update, not the full game engine or a standalone HTML.
JavaScript syntax was checked; browser
and in-game playback have not been tested in this environment.
