# Third-party software and license notices

IPB original code is licensed under Apache-2.0. Third-party components retain
their own copyrights and licenses. This file, the machine-readable inventory,
and the retained upstream license texts are included in both edition packages.

## Locked npm dependency tree

`dependency-license-inventory.json` records all 200 packages from the npm v3
lockfile. License expressions reported by the installed package metadata:

| License or SPDX expression | Packages |
|---|---:|
| MIT | 176 |
| ISC | 13 |
| MIT AND Zlib | 2 |
| Apache-2.0 | 2 |
| BSD-3-Clause | 2 |
| MIT OR GPL-3.0 | 1 |
| MIT OR GPL-3.0-or-later | 1 |
| 0BSD | 1 |
| MIT/X11 | 1 |
| Unlicense | 1 |

For `pizzip@3.3.0` and transitive `jszip@3.10.2`, IPB selects the upstream
permitted MIT option. The GPL alternative is not used. The license texts and
upstream copyright notices shipped by the 200 installed packages are retained
under `third-party/npm/` (193 upstream LICENSE/COPYING/NOTICE files were present
and copied). The machine-readable inventory covers every locked package,
including packages whose publisher expresses the license only in package
metadata.

The npm package `buffers@0.1.1` omits a license field and standalone license
file. Its MIT grant was reviewed using Debian copyright metadata for that exact
upstream version and the upstream package metadata commit. The MIT text and
attribution are reproduced below; sources:

- https://sources.debian.org/copyright/license/node-buffers/0.1.1-2/
- https://github.com/substack/node-buffers/commit/1b745ee35d33eb166e15ef1866073a07c6d7de87

Copyright (c) 2015 James Halliday

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## Runtime components

| Component | Version | License/source material shipped |
|---|---|---|
| Node.js portable runtime | 24.23.0 | Full upstream release `LICENSE`, including externally maintained library notices, under `third-party/Node.js-LICENSE-v24.23.0.txt`. Source: https://github.com/nodejs/node/blob/v24.23.0/LICENSE |
| OpenAI Secure MCP Tunnel client | 0.0.16 | Official release license report and SPDX document under `third-party/`; their SHA-256 values are pinned in `runtime-components.lock.json`. Source: https://github.com/openai/tunnel-client/releases/tag/v0.0.16 |
| Tailscale Windows client | 1.104.7 | BSD-3-Clause license under `third-party/Tailscale-LICENSE-v1.104.7.txt`. Source: https://github.com/tailscale/tailscale/blob/v1.104.7/LICENSE |

The installer obtains runtime binaries from their official sources. Tailscale
installation and Tailnet enrollment require user action. IPB does not bundle
Tailscale or OpenAI credentials.
