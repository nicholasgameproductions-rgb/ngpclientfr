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


### NGP Connect 11

No invite codes. The NGP online tab automatically lists consenting users across both editions. Go online once per tab with a chosen display name to share your presence and detected built-in public server. Go invisible at any time. Saved friends and public roster lookup remain. Self-reported names are not verified Minecraft identity. Update the standalone V2 Worker to the new v3 directory API before using this feature. See [presence/README.md](presence/README.md).
