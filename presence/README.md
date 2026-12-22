# NGP Client presence & shared worlds

Companion Cloudflare Worker for the [NGP Client](../README.md). The v3 presence directory and v5 shared-world relay are separate from the NGP Connect chat app.

## Where to start

| Symptom | First check |
| --- | --- |
| A player is missing from the directory | Check the in-game profile name and whether **Go invisible** is enabled. |
| The directory is unavailable | Check the deployed Worker’s `/health` response and the [presence handler](worker.js). |
| A world appears but joining fails | Check the [world relay](world-relay.mjs) separately. A healthy directory alone cannot confirm a playable connection. |

## Presence directory (v3)

Deploy to the existing `ngp-presence-v2` Worker using `npx wrangler deploy` from this directory. The existing PRESENCE Durable Object class and v1 SQLite migration remain unchanged. No new binding or service is required. `/health` must return version 3. The old invite API is retired.

Both editions use the username saved in the game's native profile (the base64 NBT `ngp_client_r10.p` key). No separate username or Connect setup is required. A first-launch disclosure explains that the name is public; Go invisible persists across restarts and prevents publication. The client reads only the username, and does not transmit the profile, skins or other fields. Changes to the saved username update presence automatically. The name is not account verification. Public server sharing is separately optional and off by default; only allowlisted public addresses can be shared. Lost connections expire after 90 seconds. No invite codes or friend requests. No history, IP field, private server address, account token, chat or coordinates are collected. Cloudflare necessarily processes network metadata. The directory is public to anyone who accesses the API. Client-side saved friends are retained. The Worker caps active sessions at 500; review quotas and abuse controls before large-scale rollout.

## Shared Worlds

From this directory, deploy the existing Worker after signing in to the
Cloudflare account that owns `ngp-presence-v2`.

```sh
npx wrangler deploy
```

Check `GET /v5/worlds`. A new deployment with no rooms returns
`{"worlds":[]}`. The existing presence API and Durable Object binding remain
in use.

A host generates a random 32-byte token and converts it to lowercase hex.
The room ID is the SHA-256 hex digest of that text. The host opens
`/v5/relay/<id>/host` over WSS, sends the token as its first frame, and waits
for confirmation. The directory accepts listings only while that relay has an
authenticated host connection. The host then publishes `{name, world}` with a Bearer token to
`PUT /v5/worlds/<id>`. Listings expire after 90 seconds and are refreshed
every 25 seconds during hosting. A failed refresh retries after five seconds.
The host and relay both remove the listing on disconnect, with expiry as a fallback.

Guests open `/v5/relay/<id>/guest?ready=1` and wait for the relay to confirm
that a guest slot is available before logging into the game. Older clients
can continue using the same endpoint without the query parameter. An idle
connection releases its slot after 35 seconds if it has not sent a game packet.
Each room supports up to eight guests. Worlds and player saves stay in the
host browser. The Worker forwards game traffic and stores the public listing
while it is active.


Hosts may include `visibility: "unlisted"` to hide the room from the public list.
The code is the first 12 hex characters of the room ID. `GET /v5/code/<code>`
looks up an active room, and `GET /v5/worlds/<id>` resolves a known room ID.
`GET /v5/features` advertises support for unlisted rooms and direct connections.

Hosts may opt in to WebRTC by sending `{type:"host",token,direct:true}`
as the first socket frame. New clients exchange bounded signaling messages
over that room socket. Direct connections can expose peer IP addresses.
They try a direct data channel before falling back to the existing binary
WebSocket relay. Either path uses the 1.12.2 game packets.
