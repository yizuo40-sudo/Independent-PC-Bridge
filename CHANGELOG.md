# Changelog

## v0.1.0-beta.1 — public beta

- Introduces one shared IPB Core with Cloud and Private Network edition entry points.
- Cloud configuration follows the established OpenAI Secure MCP Tunnel client path.
- Private Network configuration uses Tailscale Serve to expose the local MCP service only within the user's Tailnet.
- Adds default-deny tool grants and an isolated read-only allowlist.
- Adds 71-tool migration, dependency, permission, and security-status catalogs.
- Adds local Windows install and uninstall entry points for both editions.
- Candidate local synthetic HTTP/stdio calls and isolated install/uninstall checks passed.
- Original IPB code is licensed under Apache-2.0. Third-party components retain their own licenses.

