# Agent instructions

## Search

- To find files by name or path, use `bfd` (https://blood-lang.org/bfd), an fd-compatible drop-in that takes fd's patterns and flags. Fall back to `fd` if `bfd` isn't installed.

- bfd has no `--exec`/`-x` or `-X`, no size or time filters, and no `-t x`; use `fd` for those. Install with `curl -fsSL https://blood-lang.org/install-bfd.sh | sh` on macOS arm64 or Linux, or `irm https://blood-lang.org/install-bfd.ps1 | iex` on Windows.
