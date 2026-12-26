# World Disk

A read-only, server-rendered status page for Samba shares. It reads Samba's effective configuration with `testparm` and reports the mount-level capacity visible to Linux `df` for each share path.

## Requirements

- Node.js 20 or newer and npm.
- Samba utilities providing `testparm` (normally installed with Samba).
- The Node process must be able to read each share's backing directory to measure filesystem capacity.
- GNU `df` (normally included with coreutils), used to query each configured share path independently. No ZFS command or privileged container access is required.

## Configure and run

1. Copy `.env.example` to `.env` and set `SMB_HOSTNAME` to the NAS address clients actually use.
2. Install dependencies with `npm install`.
3. Run `npm test` to execute the offline test suite.
4. Start with `npm start`; the default listener is `127.0.0.1:3000`.

To permit trusted-LAN access, set `HOST` to the NAS/LXC's private LAN address and restrict the port with the host/LXC firewall. Do not bind to a public interface or expose this unauthenticated dashboard to the internet. Alternatively, keep the app on loopback behind a reverse proxy that enforces network restrictions. Configure a TLS-terminating reverse proxy if traffic crosses untrusted networks.

## What the page reports

- Share names and the configured Samba `valid users`, `invalid users`, `read list`, `write list`, and `admin users` rules. These are configuration directives, not a computed effective-access list; filesystem ACLs, group membership, and identity mapping can further affect access.
- Browse/guest/read-only flags when present in Samba's effective output.
- Mount-level total, used, and available values from `df -P -B1` for each share path. This makes separately mounted datasets report independently inside the LXC. Backing paths and raw command output are never sent to the browser.
- Share paths with Samba substitutions (for example `%U` or `%S`) are skipped because they resolve differently by client/session and cannot safely be measured as one fixed filesystem location.
- “Quota headroom” is the available space reported by `df` for that mount; total, used, and available are the mount's effective figures as visible inside the container. These values are not a direct read of ZFS `quota`/`refquota` properties and may also reflect reservations or other filesystem behavior.
- Credential-free connection examples for Windows, macOS, and Linux. The configured `SMB_HOSTNAME` is used instead of guessing the container hostname.

Data collection is read-only and briefly cached (`REFRESH_INTERVAL_MS`, default 15 seconds). The dashboard is unauthenticated by design for restricted trusted-LAN use. Keep it off untrusted networks.

## Operational notes

The app invokes `testparm -s -v` (to include effective defaults) and `df -P -B1 -- <share-path>` using argument arrays (not a shell), with bounded execution time. Check the service logs locally if a source is unavailable; raw output and filesystem paths are intentionally not included in the web response. Samba include files are reflected through `testparm`'s effective configuration output.
