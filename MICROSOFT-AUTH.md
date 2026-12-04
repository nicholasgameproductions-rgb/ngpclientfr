# Microsoft account integration — pending

NGP Client does not collect Microsoft passwords, device codes or tokens and does not currently authenticate Minecraft accounts. Ordinary Eaglercraft play is unchanged.

To implement genuine Minecraft Java authentication:

1. Register an NGP application at https://entra.microsoft.com/ for personal Microsoft accounts. For a browser OAuth flow, use a single-page application redirect URI with authorization code + PKCE; never put a client secret in the public repository.
2. Request Minecraft Java game-service API access through the official process: https://help.minecraft.net/hc/en-us/articles/16254801392141 and https://aka.ms/mce-reviewappid . App registration alone does not grant Minecraft API access.
3. Implement the authorized Microsoft OAuth, Xbox Live, XSTS and Minecraft Services flow, validate ownership and obtain the Java profile. Keep tokens out of logs, public files and persistent client-side storage where possible.
4. Implement or deploy a compatible, trusted WebSocket-to-Java connection bridge and integrate authenticated session handling into both game engines. The current compiled client has no verified integration for this flow. Browser sign-in alone does not turn Eaglercraft into a Java online-mode client.
5. Test account cancellation, expired tokens, invalid entitlement, account restrictions and online-mode server login. Enable the UI only after the real end-to-end flow works.

Microsoft documentation: https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow
