# Contributing to Independent PC Bridge

Thank you for helping make local MCP connections easier to configure and safer to use.

## Before opening a change

- Keep both editions on the shared Core. Do not fork tool implementations by connection method.
- Keep default-deny behavior. Do not add a tool to the opt-in list without a reviewed security case and isolated tests.
- Do not add private configuration, production credentials, user paths, personal workspaces, audit logs, or real user data.
- Preserve Node.js and npm versions in the lockfile unless a separately reviewed change requires a runtime update.
- Keep OpenAI Tunnel and Tailscale setup user-owned. Do not add hosted tunnels or collect user credentials.

## Validation

Run the GPU-free MCP fixture checks and syntax checks documented in the repository. Add synthetic fixtures for new behavior. Never treat schema registration, a mocked response, or a successful build as proof that a privileged operation is safe.

## Pull requests

Describe the behavior change, permission impact, test evidence, dependencies, and any migration. Include screenshots only when they contain no personal data or local paths. Do not submit third-party assets without distribution rights.

## License

Original IPB code is distributed under Apache-2.0; see the root `LICENSE` and `NOTICE`. Third-party code and materials retain the licenses listed in the catalog.
