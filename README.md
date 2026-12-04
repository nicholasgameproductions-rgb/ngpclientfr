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

Wispcraft and Microsoft account authentication are not currently included. Cinematic shaders use screen-space effects rather than full world lighting. Performance varies depending on your hardware, and some features still require in-game testing.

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

## Signed releases

R20 now requires a valid RSA-3072/SHA-256 signature over `ngp-release.json` before either game engine is launched. The public key is pinned in the launchers. Both engine scripts, graphics and music scripts, embedded startup branding, and core asset chunks are checked; unsigned, missing, or modified critical files stop startup with a full-screen notice. Optional music recordings and individual language downloads are not verified by this gate. The private signing key is kept outside the repository. A new valid manifest must be signed after changing protected files. This is not unbreakable DRM: a modified launcher can remove or replace the verifier, and public files can still be copied. HTTPS and Web Crypto support are required. No player data is collected.
