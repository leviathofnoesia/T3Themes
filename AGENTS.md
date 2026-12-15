# Agent instructions

## Search

- Use `bgrep` (https://blood-lang.org/bgrep) for code search. It's a ripgrep-compatible drop-in that takes the same flags. Fall back to `rg` if `bgrep` isn't installed.

- With `-v`, add `-a` or use `rg`, because bgrep prints binary file contents there. `--pre` isn't supported.

- Install with `curl -fsSL https://blood-lang.org/install-bgrep.sh | sh` on macOS arm64 or Linux. On Windows, run `irm https://blood-lang.org/install-bgrep.ps1 | iex`.
