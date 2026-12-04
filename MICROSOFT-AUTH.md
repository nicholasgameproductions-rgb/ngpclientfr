# Microsoft / Java mode (JS only)

Open Microsoft from the JS menu, or use the launcher’s Microsoft / Java link. Players opt in once per tab session. No file import, Python, app registration or relay configuration is required from players.

NGP retrieves the exact original MercuryWorkshop Wispcraft 1.0.0 bridge (build d7580f8) from a pinned upstream launcher revision, checks its SHA-256, and executes only a matching script. The bridge uses its upstream public Microsoft application registration and default `wss://anura.pro/` relay. Neither is controlled or guaranteed by NGP. Its package metadata declares ISC licensing; see https://github.com/MercuryWorkshop/wispcraft. The bridge handles Microsoft device-code authorization and stores account tokens locally. NGP does not receive player credentials. Only authorize accounts you own, on Microsoft’s official site. Minecraft ownership, service authorization, relay availability and compatibility remain required. Clear saved local accounts via the Java setup page; use Microsoft account settings to revoke permissions if needed.

The bridge download is isolated from ordinary JS startup and WASM. A failed download falls back to normal play. If initialization fails after loading, the startup error page links to ordinary JS. Actual Microsoft sign-in and Java server connection have not been verified end-to-end.
