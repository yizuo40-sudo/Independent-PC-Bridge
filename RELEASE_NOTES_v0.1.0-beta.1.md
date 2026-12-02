# Independent PC Bridge v0.1.0-beta.1

**Public pre-release for community testing.** One repository maintains the shared IPB Core and two independent installation packages.

## Choose an edition

- **Cloud Edition** uses OpenAI's official Secure MCP Tunnel client. Users create their own Tunnel, Runtime API Key, and ChatGPT Connector.
- **Private Network Edition** uses Tailscale Serve and local Bearer authentication. Users manage their Tailnet, ACLs, and compatible client.

Neither package includes or hosts a user's tunnel, Tailnet, model, credential, or workspace.

## Tool status

- 69 tool implementations are present in the shared candidate Core.
- 12 read-only tools passed isolated synthetic-fixture checks and require explicit local opt-in.
- 57 implemented tools remain disabled pending security acceptance.
- `desktop_control` and `admin_control` adapters are present, but their helper executable/AdminBroker runtime dependency is not bundled; both remain disabled.
- Default enabled tools: 0.

## Validation

Candidate runtime confirmed 71 registered tools. HTTP/stdio MCP synthetic-fixture calls, bearer-token rejection, zero-grant denial, and isolated installation/uninstallation checks passed. See the JSON evidence under `evidence/`. A clean Windows run, upgrade migration, folder-picker UI interaction, and independent security review remain outstanding.

## License

Original IPB code is licensed under Apache-2.0. The root `LICENSE`, `NOTICE`, npm license inventory, upstream third-party license texts, Tunnel Client release license report, and SPDX inventory are included in the repository and both edition ZIPs. Third-party components retain their own licenses.

## Release assets

Download the Cloud Edition and Private Network Edition ZIPs from the GitHub Release. Verify their SHA-256 values against `release-candidates/SHA256SUMS.txt`.

