# Liberate AI · Independent PC Bridge v0.1.0-beta.1

**Unleash AI. Give Intelligence the Power to Act.**

Liberate AI connects compatible AI clients to a user's own computer through the independently developed Independent PC Bridge (IPB). It is built to reduce the manual handoffs between an AI conversation and local work. Users provide and manage their own secure tunnel or private network.

Public pre-release for community testing. The package name, repository name, version, and download URLs remain Independent PC Bridge identifiers.

## Editions

- Cloud Edition: ChatGPT connects through the user's OpenAI Secure MCP Tunnel.
- Private Network Edition: compatible MCP clients connect over the user's Tailscale Tailnet.
- Both packages use the shared IPB Core. Users configure their own tunnels and private network.

## Safety and validation status

- New installations enable zero tools by default.
- 12 read-only tools passed isolated synthetic-fixture checks and require explicit local opt-in.
- 57 implemented tools remain disabled pending security acceptance.
- 2 adapters remain unavailable because their runtime dependencies are not bundled.
- Clean Windows installation, upgrade migration, GUI folder selection, independent security review, and external remote connectivity have not been verified for this public beta.

## Downloads

See the two edition ZIP assets attached to this release. Verify SHA-256 against `release-candidates/SHA256SUMS.txt` in the repository.

See the bilingual connection guides and tool catalogs in the repository README.
