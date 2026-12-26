# World Disk workspace instructions

## Project
- Read-only Node.js/Express/EJS NAS status page.
- Collect Samba effective configuration via `testparm` and mount-level capacity via `df` for each share path; do not query ZFS from the unprivileged LXC.
- Do not display backing paths, raw command output, or credentials. Keep deployment restricted to a trusted LAN.

## Implementation progress
- [x] Requirements clarified: trusted-LAN access, configured Samba rules, and per-mount capacity as visible inside the LXC.
- [x] Project scaffolded with npm dependencies and documentation.
- [x] Implemented Samba and per-share `df` collectors; responsive status dashboard and safe connection examples.
- [x] Added fixture-based parser, metrics, status-service and rendered-page tests.
- [x] Installed dependencies and verified the quota-view implementation with `npm test` (13 passing).
- [x] No project-specific VS Code extensions or task runner configuration required.
- [x] README and workspace guidance are current.
- [ ] Do not launch the server until the user confirms; default listener is loopback.

## Ongoing guidance
- Use argument arrays with bounded timeouts for system commands; never interpolate shell input.
- Treat `df` total/used/available values as mount-level effective quota capacity, not direct ZFS quota-property values.
- Preserve read-only behavior, context-sensitive output escaping, and graceful degradation when system metadata is unavailable.
