# NGP Client R20

NGP's custom browser client for Eaglercraft 1.12.2, maintained by **nicholasgp**. Two engine builds, one shared launcher interface.

[Play on NGP.lol](https://nicholasgp.lol/client/) · [WASM](https://nicholasgp.lol/client/wasm/) · [JS](https://nicholasgp.lol/client/js/)

## First launch

1. Open the [launcher](https://nicholasgp.lol/play/) and choose the recommended build. If WASM stalls or your browser lacks WASM GC, try JavaScript.
2. For multiplayer, check **Join NicholasSMP on launch** or enter `nicholasgp.eagler.host` manually. **Launch again** reuses your last build and respects the current checkbox.
3. For singleplayer, open **Check world storage** before starting a long session. Export important worlds even if persistent storage is enabled.

Worlds belong to the browser and site where you created them. If a world is missing, try the [original GitHub Pages launcher](https://nicholasgameproductions-rgb.github.io/ngpclientfr/) in the same browser profile.

[Presence and shared worlds](presence/README.md) · [Java setup](java-setup.html) · [Music update archive](docs/music-update/README.txt)

## What’s included

- WebAssembly GC and JavaScript editions.
- Built-in music player with 144 tracks, Replay, shuffle, repeat and favorites.
- 184 questionable splash texts.
- Normal, Balanced, Potato and Ultra Potato graphics presets.
- Six selectable screen-space GLSL shader profiles with adjustable bloom, sharpening, saturation, intensity and quality.
- Twelve built-in NGP interface themes, custom color editing, local wallpaper import and theme JSON import/export.
- Standard Xbox/PlayStation-compatible gamepads, configurable gameplay button mapping and native menu cursor.
- NicholasSMP preinstalled.
- Automatic Minecraft soundtrack management.

## Graphics & Music

The bottom-right bar holds **Back to site**, **Settings**, **Music**, **Friends**, **Shared Worlds** and fullscreen. Save and quit to the title screen before returning to NGP.lol.
It appears on the title screen and when you press **Esc** to pause, including
in fullscreen. The panels close when you leave those menus.

- **F8** or **Alt + P** opens Settings.
- **Alt + M** opens Music. Playback continues when you return to the game.
- **Alt + F** opens Friends.
- **View + Menu** on a controller opens Settings.

Settings remembers the last tab you used until you reload. **General** lists
the shortcuts and has buttons for fullscreen and the on-screen keyboard.
In Music, **Show current song** jumps back to the playing or selected track.
Skipping songs while paused keeps the player paused. Every launch starts with a random song, and automatic playback shuffles the whole library without repeats until the next cycle. The shuffle button refreshes the order; manual selection and repeat controls still work.

Potato and Ultra Potato use low native game options, frame-rate caps and bounded device-pixel-ratio scaling. Ultra uses two chunks and a maximum 72% render scale (minimum useful framebuffer bounds may raise the scale). Settings require restart; theme changes apply immediately.

Shaders run only in gameplay, are automatically disabled by low-end presets and use screen-space effects. Lite targets 30 updates/s; Full targets 60. These six presets are not world-space shaders. An additional optional **World lighting (beta)** profile modifies compatible native WebGL 2 terrain fragment shaders using geometric surface normals, directional sunlight, hemispheric ambient fill and separate estimates of sky and block light from the existing lightmap. Version 2 leaves torch-only surfaces unmodified and adapts the lighting mix to the native lightmap's day/night brightness. Sun direction remains fixed; no cast shadows are produced. It is disabled by default, mutually exclusive with screen-space presets, and unavailable in Potato modes. Unrecognized shader variants are left unchanged; failed shader compilation or linking falls back to vanilla. The profile is experimental in both JS and WASM, does not load Iris/OptiFine packs, and does not implement shadow maps, reflections or volumetric lighting. Check Settings → Network → Client diagnostics for seen, matched and linked variant counts. Zero linked variants means the renderer has not successfully linked a compatible variant. Actual performance and visual output need live testing.

## Singleplayer worlds

Open **Singleplayer** in either launcher. Use the same browser profile and site
address to find existing saves. Both launchers still use the `worlds`
database setting. If a save appears missing, return to the URL where you last
played before creating a replacement world or clearing site data.

The WASM launcher keeps rendering in WASM and loads the JS 1.12.2 server
when you open Singleplayer. It needs the JS engine file (about 16 MB before
compression) and skin-patch.js on the same site. This works around the WASM
server regenerating saved terrain. It cannot restore chunks already overwritten.
Back up important worlds before testing. Use **Save and Quit** and wait for the
title screen before closing the tab.

The JS launcher gives the singleplayer worker a stable engine URL. Both
launchers check the size of every game package part and retry incomplete
downloads. If startup names a damaged or missing part, restore that file from
the repository and try again. Both launchers check whether browser storage can
write before starting the game. If storage is unavailable, open the client in
a regular tab with site storage enabled before relying on singleplayer saves.

### Shared Worlds

**Host** from Singleplayer with **Esc → Open to LAN → Start shared world**.
On WASM, use the launcher’s **Open to LAN** button beside the game. Choose
**Unlisted** to keep the world off the public list and share its join code.
Keep your tab open while guests play. **Stop hosting** disconnects guests.
**Save and Quit** saves the host's world.

**Join** from **Shared Worlds** on the title screen. Pick a listed world or
enter the host's 12-character code. WASM opens the JS launcher and resumes
the join after startup. That launch skips the optional Java server bridge.
Open the normal launcher to use the bridge afterward.

Both players can choose **Allow direct connections** to try WebRTC. This can expose
peer IP addresses. If the network blocks WebRTC, the NGP relay carries game
traffic automatically. Leaving this option off uses the relay from the start. The game and
world format are still 1.12.2. NGP join codes work between NGP launchers.

Each join has a temporary player name, so guest progress does not carry
across reconnects. You can host a copy if you want to keep the original world
separate.

If the connection drops, return to the title screen and open **Shared Worlds →
Retry join**. This reconnects through the relay and works with unlisted worlds.
If the world is full, wait for a spot. If the host closed it, ask them to reopen
sharing. The first JS launch may take longer while it loads the game assets.

The [NGP Presence Worker](presence/README.md#shared-worlds) serves the public
directory and forwards game traffic. World saves stay in the host browser.

## R20 changes

- Fixed outdated release numbers.
- Improved startup and loading screens.
- Cleaned up the graphics and music menus.
- Fixed several broken links.
- Replaced old menu themes.
- Improved credits character rendering.
- Fixed the credits scrolling issue.
- Corrected the crash-report header.
- Updated the NicholasSMP connection address.
- Removed every damn aux reference.
- Preserved existing worlds and player profiles.

## Known limitations

Java/Microsoft sign-in is available through the automatically loaded third-party bridge when reachable; it has not been verified end-to-end. Cinematic shaders use screen-space effects rather than full world lighting. Performance varies depending on your hardware, and some features still require in-game testing.

## Credits & Notices

**NGP edition: nicholasgp**

Original upstream attribution and licensing information can be found in `THIRD-PARTY-NOTICES.txt`.

Only redistribute music and other third-party content with the appropriate permission.

## Hosting the client

Upload the entire directory structure to your hosting provider. Do not rename or remove random engine files and then wonder why the client won't load.

---

20 revisions later, we're still calling it R20.

**Nicholas Game Productions**

## NGP content and branding

Original NGP-specific material is reserved to its rights holder. Public access is intended for playing the client, not a general grant to rebrand or redistribute protected NGP contributions. See [NGP-RIGHTS.md](NGP-RIGHTS.md) for scope, permissions and automated-reuse restrictions. Upstream licenses, GitHub's Terms of Service and applicable law remain unaffected.


## Friends and presence

Add a username once; Friends scans the built-in server directory and optional custom saved WSS addresses using public Eaglercraft MOTD rosters. Join uses the server where a friend is currently listed. Public status is not verified identity or global presence. Hidden, partial or unavailable rosters mean unknown, not offline. Checks run only while Friends is open every 45 seconds in batches of four (24 servers maximum). No usernames are sent in status requests. The list is local. Both WASM and JS load the integrity-pinned upstream bridge before the engine. Open Wispcraft Settings in Multiplayer to sign in; use `?java=0` to disable it. See [MICROSOFT-AUTH.md](MICROSOFT-AUTH.md).


### Presence update (Connect 12)

No invite codes. The NGP online tab automatically lists consenting users across both editions. Go online once per tab with a chosen display name to share your presence and detected built-in public server. Go invisible at any time. Saved friends and public roster lookup remain. Self-reported names are not verified Minecraft identity. Update the standalone V2 Worker to the new v3 directory API before using this feature. See [presence/README.md](presence/README.md).

Theme imports accept PNG/JPG/WebP wallpaper images and validated NGP theme JSON. No remote images or scripts are imported. Themes affect NGP panels and startup screens, not Minecraft's native canvas menu or terrain textures. Existing graphics choices, friends, worlds and account settings are retained.

## Controller support (R20 Connect 13)

Connect a standard browser-mapped USB/Bluetooth gamepad, press a button, then open Settings → Controller. Enable it and save; settings apply immediately. Left stick moves, right stick looks, A/Cross jumps, B/Circle sneaks, X/Square opens inventory, Y/Triangle swaps offhand, LT/L2 uses items, RT/R2 attacks, LB/RB scroll hotbar, left stick click sprints, right stick click changes perspective, Menu/Options pauses. Native canvas menus use a controller cursor (sticks or D-pad, A select, B back, X right click). Gameplay buttons, deadzone, sensitivity, stick swap, curve and menu speed are adjustable. A live input tester is included. Default Minecraft keyboard bindings are assumed. The adapter releases held inputs when focus, menu, controller or pointer-lock state changes and requires neutral input before resuming. Browser security can require a genuine mouse click to acquire pointer lock; no browser restriction is bypassed. The physical controller and in-game behavior have not been tested on real hardware. The launcher and NGP panels have been restyled without replacing the native Minecraft canvas or existing game assets.

## R20 Connect 14 — controller and fullscreen

F8, Alt+P and View + Menu open NGP Settings from the title screen or pause menu. General links to all settings, Friends, Music, fullscreen and the on-screen keyboard. Fullscreen requests on the game canvas/frame are redirected to the document root so NGP controls remain in the fullscreen subtree. Native game pointer lock is not bypassed. Controller input is enabled by default for new installs; existing saved choices remain. Controller UI navigation works in NGP panels even when gameplay controls are disabled. Use A/Cross to select, B/Circle to close, D-pad/stick to navigate, left/right to change sliders and selects. View/Share opens in-game Minecraft chat and its on-screen keyboard (if the game releases pointer lock); View + X/Square opens the native text keyboard in menus. Keyboard A selects, X deletes, Y inserts space, Menu submits, B closes. Text is sent only on explicit confirmation and only while the game is unlocked. Native input uses synthesized keyboard/mouse events and assumes default Minecraft bindings; engine/browser compatibility and physical devices require live testing. This is in-game chat, not cross-server global chat.

## R20 Connect 15

Fullscreen keeps the title and pause menu settings accessible by button or controller shortcut (hold Menu/Options for 650 ms or View + Menu). Tap View for chat; View + X opens the menu text keyboard. The chat composer accepts keyboard input, paste and controller editing. Explicit Send submits via the game's native key event path; Cancel returns to the native chat screen or closes chat opened by the adapter. Chat delivery and pointer lock still depend on the engine/browser. No global chat or automatic messages. Browser pointer lock may still require a genuine mouse click; full hardware testing of both builds is outstanding. Settings, themes and saved profiles are preserved.

## R20 Connect 16 — reliability pass

Both launchers show asset download progress, retry failed downloads once, time out stalled requests and offer an alternate-engine link on startup failure. Only valid WSS join addresses are accepted. Settings → Network includes copyable diagnostics without usernames, server addresses or tokens. Unchanged graphics/relay settings no longer reload the client; active worlds prompt before restart when the engine reports world state. Controller polling backs off when no standard pad is connected or the page is hidden. The on-screen keyboard closes on hidden tabs and supplies Shift for supported punctuation. Native engines, saved data, music, themes and the existing presence service are unchanged. Live hardware, fullscreen, account sign-in and multiplayer verification remain required.

## R20 Connect 17 — chat and UI

Native T chat remains unchanged. In-game F9 or controller View opens the optional chat composer through native T; F9 can also attach to already-open chat. Enter or controller Menu sends; Esc closes. Input uses window keydown/keyup, paced in batches, and stops on loss of focus or eligible game screen. The composer retains unsent drafts in memory. Interrupted input must be checked in native chat before retrying. Settings and Music are available on the title screen and pause menu. Compact flat rows and simpler typography replace the previous cards. Both launchers share the changes. Live chat delivery and physical controller/WASM gameplay need testing.

## R20 Connect 18 — expanded Server Hub

27 public WSS server entries (18 additions), NicholasSMP first. Curated using public player activity, votes, and advertised Eaglercraft compatibility from TopEaglerServers, EaglercraftServers and Eaglerboard on December 4, 2026. The shared server-directory.js drives both engine launchers and the Friends directory; the JSON mirror remains available. Friend roster refresh is capped at 24 addresses with saved servers taking priority. Opt-in cross-server presence still uses the existing deployed worker allowlist; additional servers can be joined and scanned for public rosters, but automatic presence sharing on new servers requires a coordinated worker allowlist update. Addresses are directory-verified, not end-to-end gameplay tested, and availability may change.

## R20 Connect 19 — skin compatibility

The JS launcher applies a guarded patch to its existing compiled engine: clamp stale skin selection indexes, reset selection before saving after clearing imports, keep the native profile preview facing forward, and repair opacity of base UV layers during PNG import. The original engine is retained as a fallback if the patch cannot load. JS English profile labels and borders are simplified. Both builds include Settings → Skins, a local PNG validator, legacy 64×32 converter, front/back preview, classic/slim preview model and corrected 64×64 PNG export. Import that file in the native profile and choose the matching model. The tool does not touch stored profiles, packet IDs, remote skins or capes. The compiled WASM native profile renderer is unchanged; native rendering and cross-client synchronization need live testing.

Music controls: Replay keeps paused tracks paused; Back restarts the current track after three seconds, or goes to the previous track when pressed near the start. Reshuffle refreshes the order. Manual selections enter playback history.

### Backups

Settings → General exports and imports graphics settings (import stages values for review before restart). A read-only world storage snapshot can be exported from the title screen on browsers that support IndexedDB database enumeration. It preserves keys, schema metadata and supported binary values, with bounded memory usage. The snapshot is a recovery aid, not an EPK or directly playable world import. Native export/import is preferred for playable worlds. No automatic restore or database overwrite is performed; live engine compatibility and actual world snapshot recovery are unverified.

Settings now shows pending changes, offers discard and graphics defaults, and blocks a graphics/relay restart while a world is loaded. Relay addresses are not changed by graphics defaults. Music includes a preview of the upcoming shuffle, multiword search, cancellation feedback while loading, and optional browser media controls. Both engine entry pages use the same updated modules. Existing graphics, worlds and music libraries are preserved.

The standalone CDN's `/admin/` entry opens the client section of the NGP administration hub. It does not access local player worlds or browser storage.

## R20 reliability maintenance

The WASM integrated-server compatibility hook remains active across multiple singleplayer sessions in the same tab, and the JS server download has a timeout. Storage checks abort late database upgrades. Shared Worlds cleans up guest channels even if the integrated worker has stopped, limits WebRTC queued bytes, and refuses direct negotiation unless the host enabled it. Both launcher cache versions were bumped. No saved-world schema, compiled engine, track library or profile namespace changes were made. These are source-level repairs; repeated world saves, cross-browser multiplayer and physical controller behavior still require live gameplay testing.
