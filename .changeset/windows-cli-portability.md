---
"uniskin": patch
---

Fix `init --dry-run` printing backslash paths in the diff header on Windows
(forward slashes now), and drop `shell: true` from the CLI's package-manager
spawns — modern Node resolves `.cmd` executables via PATHEXT itself, and the
shell turned any future user-influenced argument into an injection sink.
