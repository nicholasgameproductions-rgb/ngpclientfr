# NGP Client — R20

A custom Eaglercraft 1.12.2 client developed and maintained by **nicholasgp** under Nicholas Game Productions.

## Features

- WebAssembly GC and JavaScript editions.
- Built-in music player with 99 songs.
- 184 questionable splash texts.
- Normal, Balanced and Potato graphics presets.
- Optional Cinematic GLSL shaders.
- Custom menu themes and loading screens.
- Custom LAN relay configuration.
- NicholasSMP preinstalled.
- Automatic Minecraft soundtrack management.

## Graphics & Music

Graphics and Music are located in the bottom-right corner. Both controls disappear during gameplay because nobody wants buttons covering their screen while fighting.

- **Alt + P** — Graphics settings
- **Alt + M** — Music player

Potato mode reduces unnecessary graphics settings without destroying your resolution. Changing graphics presets requires restarting the client.

Cinematic shaders are optional. If your computer starts sounding like a Boeing 747, turn them off.

## R20 Changelog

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

## Known Limitations

Java/Microsoft sign-in is available through the automatically loaded third-party bridge when reachable; it has not been verified end-to-end. Cinematic shaders use screen-space effects rather than full world lighting. Performance varies depending on your hardware, and some features still require in-game testing.

## Credits & Notices

**NGP edition: nicholasgp**

Original upstream attribution and licensing information can be found in `THIRD-PARTY-NOTICES.txt`.

Only redistribute music and other third-party content with the appropriate permission.

## Deployment

Upload the entire directory structure to your hosting provider. Do not rename or remove random engine files and then wonder why the client won't load.

---

20 revisions later, we're still calling it R20.

**Nicholas Game Productions**

## NGP content and branding

Original NGP-specific material is reserved to its rights holder. Public access is intended for playing the client, not a general grant to rebrand or redistribute protected NGP contributions. See [NGP-RIGHTS.md](NGP-RIGHTS.md) for scope, permissions and automated-reuse restrictions. Upstream licenses, GitHub's Terms of Service and applicable law remain unaffected.


## NGP Connect

Add a username once; Friends scans the built-in server directory and optional custom saved WSS addresses using public Eaglercraft MOTD rosters. Join uses the server where a friend is currently listed. Public status is not verified identity or global presence. Hidden, partial or unavailable rosters mean unknown, not offline. Checks run only while Friends is open every 45 seconds in batches of four (24 servers maximum). No usernames are sent in status requests. The list is local. Both WASM and JS load the integrity-pinned upstream bridge before the engine. Open Wispcraft Settings in Multiplayer to sign in; use `?java=0` to disable it. See [MICROSOFT-AUTH.md](MICROSOFT-AUTH.md).

### NGP Connect (R20 Connect 10)

Both editions now include opt-in encrypted friend presence, independent of public server player lists. The official Cloudflare Worker endpoint is built in; no player-side endpoint configuration is required. Public roster discovery remains available if the service is unavailable. Players exchange private invite codes, and choose Go online (opt-in for the current tab session). The client reports a server only when its own game-screen state and a unique recent binary WebSocket connection agree; ambiguous connections are shown as client online, not a guessed server. See [presence/README.md](presence/README.md) for deployment, limitations and privacy.

Connect 9 simplifies private friend setup, adds a real Connect/retry control, and shows connection errors under Connection & privacy. The service remains opt-in for sharing.

Connect 10 uses the standalone NGP Presence V2 Worker deployed by the maintainer.
