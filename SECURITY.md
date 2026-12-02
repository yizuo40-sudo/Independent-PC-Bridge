# Security policy

IPB can expose local files and desktop or process operations to an AI client. Treat permission changes as security-sensitive.

## Current support status

This is a public beta. It has not received an independent security audit. The 12 read-only tools passed isolated synthetic-fixture calls; this is not an independent security audit. Fifty-seven implemented tools remain default-denied pending security acceptance. `desktop_control` and `admin_control` depend on a helper executable and a separate broker that are not bundled; they remain unavailable and disabled.

## Reporting a vulnerability

Please do not publish an unpatched vulnerability in a public Issue. Use GitHub's private Security Advisory reporting for `yizuo40-sudo/Independent-PC-Bridge` when available. If private Security Advisories are unavailable, contact the repository owner through the GitHub profile privately. Do not include live tokens, personal files, or credentials in a report.

Include the affected edition/version, Windows version, exact reproduction steps using synthetic data, expected and observed behavior, and sanitized logs. The maintainers will acknowledge and triage reports before public disclosure.

## Safe configuration

- Start with a dedicated workspace, not an entire drive.
- Keep tool grants at zero until the owner explicitly selects a capability.
- Keep OpenAI Runtime API Keys and IPB Bearer tokens out of source control and chat.
- Use a dedicated least-privilege OpenAI Runtime API Key. Do not use an Admin Key in the long-running tunnel client.
- Use Tailnet ACLs and IPB Bearer authentication together; network membership alone must not imply tool access.
- Review third-party licenses and signatures before installation.

