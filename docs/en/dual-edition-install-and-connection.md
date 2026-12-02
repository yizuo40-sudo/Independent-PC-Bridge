# IPB dual-edition installation and connection guide

> **Public beta.** A clean Windows installation, independent security review, and full end-to-end acceptance are incomplete. This guide distinguishes verified behavior from untested flows. Use a dedicated workspace and do not connect this beta to a production IPB service.

## Shared prerequisites

The scripts target Windows. They reuse detected Node.js 24 or download the pinned official portable Node.js 24.23.0 archive and check its SHA-256. Core is copied into the selected program directory; workspace authorization and user settings live under `%LOCALAPPDATA%\IndependentPCBridge\<Edition>`. Select a dedicated workspace; the template grants read access to that folder only.

The shared installer was run separately for Cloud and Private Network in isolated D-drive program folders. Both reused Node.js 24.22.0, installed locked dependencies, created empty tool-grant files, and then passed the uninstall flow: the program folder was removed while settings and the workspace remained. Cloud downloaded the pinned tunnel-client 0.0.16 and verified its SHA-256. The Private Network check declined Tailscale installation, so no system networking software was changed. Folder-picker GUI interaction, a clean Windows machine, and upgrade migration remain untested. Unmarked non-empty program folders are rejected.

```mermaid
flowchart LR
  A[Choose edition] --> B[Choose empty program folder]
  B --> C[Choose dedicated workspace]
  C --> D[Check Node.js 24]
  D --> E[Copy shared Core]
  E --> F[Write per-user settings and read-only grant]
  F --> G[Install locked dependencies]
  G --> H[Local MCP service / loopback]
  H --> I[Configure the relevant client]
```

## Cloud Edition: OpenAI Secure MCP Tunnel → ChatGPT

### Intended flow

1. Install shared Core and the official `tunnel-client` 0.0.16 package (pinned SHA-256), and choose a program directory and read-only workspace. The installer reuses Node.js 24 or installs a verified portable copy.
2. Create a dedicated Tunnel in OpenAI Platform and a Runtime API Key limited to Tunnels Read + Use. Tunnel administrators use a separate Admin Key for resource management; never give an Admin Key to the long-running client.
3. Enter the dedicated Tunnel ID and Runtime Key when starting. The key is written to a current-user-restricted local file and the profile stores only a `file:` reference.
4. `tunnel-client` makes an outbound HTTPS connection to the OpenAI control plane, polls work, and dispatches MCP calls to the local Core as a stdio child. It does not require a public inbound MCP port. Local health/UI endpoints stay on loopback.
5. Keep the client running, then create/select the matching Tunnel in ChatGPT Settings > Connectors. The ChatGPT user must also have Tunnels Read + Use. Verify with a read-only status call and a synthetic file inside the authorized workspace.
6. Stop the local client to disconnect. Revoke the Runtime Key, remove the Connector, and delete the dedicated Tunnel separately as needed. Uninstall preserves the workspace.

### Current candidate status

The candidate follows OpenAI's official customer-run `tunnel-client` flow rather than inventing a public tunnel or OAuth replacement. The Runtime Key authenticates the local tunnel client to the control plane; ChatGPT uses the same Tunnel resource and checks the user's organization permissions. The established IPB 0.3.5 production setup has already connected successfully to ChatGPT, validating this Cloud architecture. This candidate separately passed local stdio/HTTP MCP and permission-isolation tests. IPB supplies the connection and configuration logic; each downloader creates their own Tunnel, Runtime Key, and ChatGPT Connector with their own account. The developer does not provision a tunnel for each user. The pinned Windows x64 0.0.16 ZIP is 28,122,468 bytes with SHA-256 `edef7241b0c647fcb30f1a80ff376b6b25c51927960f257a3f01e21b17c2aba6`; the installer also fetches and verifies the official license and SPDX sidecars. See the [official tunnel-client repository](https://github.com/openai/tunnel-client), the [0.0.16 release](https://github.com/openai/tunnel-client/releases/tag/v0.0.16), and the [Secure MCP Tunnel guide](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels).

The tunnel client retries control-plane polling during transient disconnects. The candidate launcher restarts the client after a nonzero process exit, with bounded backoff; it does not run two stdio clients for the same Tunnel ID concurrently. Verify `/readyz`, control-plane polling, and a real ChatGPT read-only call before claiming recovery. Stopping the client does not delete the Tunnel. Revoke the Runtime Key before deleting its local key file.

## Private Network Edition: Tailscale route

### Intended flow

1. Install shared Core and portable Node with the Private Network entry point. If Tailscale is missing, the installer can offer its official signed MSI and ask Windows for installation approval; account login remains the user's action.
2. Sign in to the same tailnet on this PC and the compatible MCP-client device. Limit allowed devices with tailnet ACLs.
3. Start the local IPB HTTP MCP service on `127.0.0.1:8788`, then run `Enable-IPBPrivateNetwork.ps1`. After verifying HTTPS Serve port 8443 is unused, it maps `https://<device-name>:8443` to the loopback service.
4. Configure the MCP client URL as `https://<device-name>:8443/mcp` with `Authorization: Bearer <IPB access token>`. The access token is available locally from `Show-IPBAccessToken.ps1`; never paste it into chat or commit it.
5. Test read-only status and a synthetic file in the authorized workspace. Recovery is Tailscale network → Serve status → client reconnect. Tailnet ACL revocation and IPB Bearer rotation are separate controls.

### Current candidate status

The candidate installer detects Tailscale and can offer its signed official installer, and the edition includes the Serve configuration flow for a user's own Tailnet. Tailnet enrollment, device authorization, client participation, and network reachability are configured by the downloader; IPB supplies the local MCP service, Serve setup entry point, and separate Bearer authentication. This candidate passed local MCP and authorization checks. This computer was not joined to a user's Tailnet, so we did not create a network on their behalf or claim every client/network combination was verified. Network access is gated by the Tailnet ACL and separately by IPB Bearer authentication. See [official Serve CLI documentation](https://tailscale.com/docs/reference/tailscale-cli/serve) and [Windows MSI installation](https://tailscale.com/docs/install/windows/msi).

## Permissions and security boundary

- All 71 tools are listed in the capability matrix. By default, no tool is exposed. The local owner may explicitly select from 12 read-oriented tools that passed the isolated HTTP/stdio fixture suite using `Enable-IPBTools.ps1`; the other 59 cannot be enabled by the installer and remain fail-closed.
- The access template grants read access only to the user-selected workspace. Write, command, process, desktop, administrative, download, and external network capabilities are disabled by default.
- Tool registration or historical use does not mean this candidate passed security acceptance. Historical evidence in the matrix only records tool names found in prior call records.
- Installer-generated credentials use Windows DPAPI for the current user, but end-to-end sign-in, credential delivery, revocation, and client compatibility remain unverified.
- Never commit tokens, private paths, audit logs, task data, or real personal workspace contents.

## Install, repair, and uninstall

- Install: run `Install-IPBCloud.ps1` or `Install-IPBPrivateNetwork.ps1`. The installer reuses Node 24 or downloads and hash-verifies portable Node. Cloud downloads and verifies pinned tunnel-client 0.0.16; Private Network detects Tailscale and offers the official signed installer after user consent. Both isolated local install flows have been exercised.
- Start: Cloud runs `Start-IPBCloud.ps1` and requires a dedicated Tunnel ID + Runtime Key. Private Network runs `Start-IPBPrivateNetwork.ps1` and uses the local IPB access token. Stop the foreground service with Ctrl+C. For tailnet access, start the service first, then run `Enable-IPBPrivateNetwork.ps1`.
- Repair: rerunning the installer may retry locked dependency installation; it is not a supported upgrader. Unmarked non-empty folders are rejected and settings are not migrated.
- Uninstall: stop the service. For Cloud, revoke the candidate Runtime Key in OpenAI Platform first. For Private Network, run `Disable-IPBPrivateNetwork.ps1` to remove the candidate HTTPS Serve mapping. Then run the matching `Uninstall-IPB*.ps1`. Both isolated uninstall flows were exercised; the program directories were removed while workspace and settings remained. Tailscale itself remains installed.
- The synthetic-fixture MCP test and local install/uninstall checks ran in isolated D-drive paths. Folder-picker GUI interaction, clean-Windows installation, and upgrade migration were not exercised. We did not create or join a test Tunnel/Tailnet; users configure their own network connection as part of deployment.

## Acceptance status

Isolated HTTP and stdio MCP call tests passed: missing/wrong bearer tokens were denied, initialize succeeded, all 12 read-only allowlisted tools worked against synthetic fixtures, all 71 tools were confirmed registered, and a write tool remained unavailable. A fresh installation exposes zero tools until the local user creates an explicit grant. Tunnel and Tailnet provisioning are downloader-owned deployment steps, not blockers to delivering the IPB software. The production 0.3.5 Cloud architecture has prior successful ChatGPT connection evidence; this candidate did not repeat account-specific network setup for each user. Both editions passed local install/uninstall checks. Folder-picker GUI interaction, clean-Windows installation, and upgrade migration remain untested.

