# NGP Connect directory (v3 API)

Deploy to the existing `ngp-presence-v2` Worker using `npx wrangler deploy` from this directory. The existing PRESENCE Durable Object class and v1 SQLite migration remain unchanged. No new binding or service is required. `/health` must return version 3. The old invite API is retired.

Both editions use the username saved in the game's native profile (the base64 NBT `ngp_client_r10.p` key). No separate username or Connect setup is required. A first-launch disclosure explains that the name is public; Go invisible persists across restarts and prevents publication. The client reads only the username, and does not transmit the profile, skins or other fields. Changes to the saved username update presence automatically. The name is not account verification. Public server sharing is separately optional and off by default; only allowlisted public addresses can be shared. Lost connections expire after 90 seconds. No invite codes or friend requests. No history, IP field, private server address, account token, chat or coordinates are collected. Cloudflare necessarily processes network metadata. The directory is public to anyone who accesses the API. Client-side saved friends are retained. The Worker caps active sessions at 500; review quotas and abuse controls before large-scale rollout.

## Hosted Worlds API

`GET /v4/worlds` lists publicly advertised rooms. An engine with working LAN
hosting can publish `{name, world, relay, code}` to
`PUT /v4/worlds/<id>`, where `id` is the lowercase SHA-256 hex digest
of a randomly generated 32-byte token encoded as lowercase hex. Send that
hex token as a Bearer credential. Reuse it to refresh the listing every
25 seconds while the relay connection is open. Send an authenticated
`DELETE` to the same URL when hosting stops. Listings expire after 90 seconds
and the directory holds up to 200 active rooms.

The launcher should advertise only explicitly public rooms. The listing
includes the relay and its join code, so anyone who can read the API can
use them. The directory does not check whether a relay code is live.
JS and WASM still need game-engine integration for hosting and joining.
