# Windows AI Computer-Use MCP Bridge | Liberate AI

[![Core MCP CI](https://github.com/yizuo40-sudo/Independent-PC-Bridge/actions/workflows/core-mcp-ci.yml/badge.svg?branch=main)](https://github.com/yizuo40-sudo/Independent-PC-Bridge/actions/workflows/core-mcp-ci.yml)

### Connect MCP-compatible AI clients to tools on your authorized Windows PC. You manage the tunnel or Tailnet.

**Unleash AI. Give Intelligence the Power to Act.**

Why can a capable AI explain what to do, yet still leave you copying code, moving files, forwarding commands, and reporting results by hand?

**Liberate AI is built to close that gap.**

Powered by our independently developed **Independent PC Bridge (IPB)** technology, Liberate AI connects MCP-compatible AI to a personal computer. Within permissions the owner grants, AI can call local tools, receive their results, and continue its work with that context. Fewer handoffs between conversation and computer; more room for AI to take part in getting work done.

IPB provides one shared Core with two connection editions: Cloud Edition for ChatGPT users connecting through OpenAI Secure MCP Tunnel, and Private Network Edition for compatible MCP clients that can reach the user's Tailscale Tailnet. Users set up their own tunnel or private network; IPB does not host remote services.

> IPB provides the software, tools, and connection configuration logic. Users create their own OpenAI Tunnel or configure their own Tailnet. IPB does not host user tunnels, accounts, or remote services.

[简体中文](README.md) · [Install and connect](docs/en/dual-edition-install-and-connection.md) · [71-tool catalog](docs/tool-catalog-en.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

**Release status:** v0.1.0-beta.1 Public Pre-release under Apache-2.0.

## Two connection editions, one shared Core

| Edition | For | Connection path | Set up by the user |
|---|---|---|---|
| **IPB Cloud Edition** | ChatGPT Connector users | ChatGPT → OpenAI Secure MCP Tunnel → official local tunnel-client → IPB Core over stdio | OpenAI Tunnel, Runtime API Key, ChatGPT Connector |
| **IPB Private Network Edition** | MCP clients that can join the same Tailnet | Client → Tailscale HTTPS/Serve → local loopback MCP → IPB Core | Tailscale account, Tailnet device authorization, compatible MCP client |

Both editions use `packages/ipb-core/runtime`. Edition folders contain connection entry points, configuration, and authentication handling; they do not duplicate tool implementations.

### Architecture

```mermaid
flowchart LR
  subgraph Cloud Edition
    C[ChatGPT Connector] --> O[OpenAI Secure MCP Tunnel]
    O --> T[Official tunnel-client on PC]
    T -->|stdio| CORE[Shared IPB Core]
  end
  CORE --> G[Local permissions and grants]
  G --> W[Tools explicitly enabled by the owner]
```

```mermaid
flowchart LR
  A[Compatible MCP client] -->|Tailnet HTTPS| TS[Tailscale Serve]
  TS -->|loopback proxy only| H[Local HTTP MCP]
  H -->|Bearer authentication| CORE[Shared IPB Core]
  CORE --> G[Default deny and tool grants]
  G --> W[Tools explicitly enabled by the owner]
```

Private Network requires the MCP client device to reach the user's Tailnet. Not every cloud AI platform can join Tailscale. Tailnet reachability and IPB tool permissions are separate controls.

## More than answers: action within your permission

IPB's 71-tool capability catalog covers areas such as files and projects, program execution, hardware and model information, office documents, and desktop operations. The catalog describes the intended capability scope, not universal availability: 12 read-only tools passed isolated synthetic-data checks and can be explicitly enabled; 57 remain disabled pending security acceptance; 2 are unavailable because their runtime dependencies are missing. Fresh installations grant zero tools by default.

## Tool capabilities and permission status

All 71 capabilities from IPB 0.3.5 have been compared against the candidate repository. Code migration and security availability are reported separately:

| Status | Count | Current behavior |
|---|---:|---|
| Core implementation migrated | 69 | 12 read-only tools passed isolated synthetic-data checks and are available for explicit opt-in; 57 remain disabled pending security acceptance |
| Adapter migrated, runtime dependency not bundled | 2 | `desktop_control` requires a desktop helper; `admin_control` requires a separate AdminBroker. Both remain unavailable and disabled |
| Enabled by default | 0 | A fresh install exposes no tools automatically |

Capabilities cover status, files, task execution, downloads/Git, office documents, desktop control, and advanced administration. See the [English catalog](docs/tool-catalog-en.md), [Chinese catalog](docs/工具目录-zh.md), and [source 71-tool matrix](packages/ipb-core/catalog/71-tool-capability-matrix.csv) for dependencies, migration status, permissions, and acceptance notes. Registration in the catalog does not mean a capability passed security review.

## Downloads

Public beta: `v0.1.0-beta.1` (Pre-release). Download the two independent ZIP assets from this repository's Releases page:

| Installer | File | Size | SHA-256 |
|---|---|---:|---|
| Cloud Edition | `Independent-PC-Bridge-Cloud-Edition-v0.1.0-beta.1.zip` | ~0.42 MB | [SHA-256](release-candidates/SHA256SUMS.txt) |
| Private Network Edition | `Independent-PC-Bridge-Private-Network-Edition-v0.1.0-beta.1.zip` | ~0.42 MB | [SHA-256](release-candidates/SHA256SUMS.txt) |

Download: [v0.1.0-beta.1 Release](https://github.com/yizuo40-sudo/Independent-PC-Bridge/releases/tag/v0.1.0-beta.1). ZIP files provide the installer and source entry points. They do not include OpenAI accounts, tunnels, Tailscale networks, a Node.js dependency cache, or user data. The installer detects Node.js 24 and installs Core dependencies from the lockfile; Cloud fetches the pinned official tunnel-client. Private Network offers the signed official Tailscale installer when needed, while sign-in remains the user's action.

## Install

1. Download the ZIP for your connection method from the Release and extract the whole archive.
2. Run the matching Cloud or Private Network installer entry. Select a program folder and a dedicated authorized workspace.
3. The installer detects and reuses Node.js 24. If missing, it downloads the official portable runtime and checks the pinned SHA-256.
4. Follow the connection guide. Cloud users create their own Tunnel and Runtime API Key in OpenAI Platform; Private Network users join their Tailnet and authorize devices.
5. Use the local IPB tool selection entry to explicitly grant tools. A fresh installation starts with zero grants.
6. Start IPB, then configure the connection in your own AI/MCP client.
7. Run the environment checks. Use the edition's uninstall entry when removing the program; user workspace and settings are preserved.

Full guides: [English installation and connection](docs/en/dual-edition-install-and-connection.md) · [中文图解教程](docs/zh/双版本连接与安装说明.md)。

## Status and security

- The candidate follows the established, successfully used 0.3.5 Cloud connection architecture. Candidate Core HTTP and stdio MCP calls, Bearer rejection, and 12 read-only tool grants passed synthetic-fixture checks. See the [acceptance record](evidence/connection-acceptance-20261202.json).
- Both edition entry points were installed and uninstalled in isolated D-drive directories; user settings and workspaces remained. See the [local install acceptance record](evidence/local-install-acceptance-20261202.json). A clean Windows end-to-end test and independent security review are still pending. Do not present the 57 disabled tools as ready.
- Users create and manage their own tunnel or Tailnet. Network reachability does not grant tool permission, and tool permission does not expose a network endpoint.
- Never commit the Cloud Runtime API Key or IPB Bearer token. Store credentials only through local secure prompts and private client settings.
- Do not grant an entire drive by default. Start with a dedicated workspace and enable tools individually.
- Third-party runtimes and dependencies retain their upstream licenses; their inventory, attributions, and license texts are included in the repository and both edition packages.

## Feedback and contribution

For install or compatibility issues, include the Windows version, Node.js version, edition, failing step, and sanitized logs. Never attach tokens, a full user directory, audit logs, or private files.

- [Report an issue](https://github.com/yizuo40-sudo/Independent-PC-Bridge/issues/new/choose)
- [Privately report a security issue](SECURITY.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

Please do not open public issues for unpatched security vulnerabilities. Follow SECURITY.md for private reporting.

## License and acknowledgements

Original IPB code is licensed under Apache-2.0; see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE). OpenAI tunnel-client, Node.js, Tailscale, and npm packages retain their upstream notices and licenses. See [THIRD_PARTY_NOTICES.md](packages/ipb-core/catalog/THIRD_PARTY_NOTICES.md) and `packages/ipb-core/catalog/third-party/`.





