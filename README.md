# nftables for Zed

Local development extension that adds Tree-sitter syntax highlighting for
nftables rulesets.

## What it supports

- `*.nft` files automatically.
- Files whose name ends in `nftables.conf`, including the usual
  `/etc/nftables.conf`.
- Comments, strings, IP/MAC literals, variables and set references, commands,
  object declarations, verdicts, packet protocols, common selectors, and
  rule/object options.

The grammar is [hanazuki/tree-sitter-nftables](https://github.com/hanazuki/tree-sitter-nftables), pinned to commit
`c43e8d3af7e0b1281c8543ffdcfad36183681773` (13 July 2026). It was selected
over the two older public alternatives because it has the most recent activity,
a complete test suite, and current Tree-sitter metadata. It is GPL-2.0-only;
this extension downloads and compiles the grammar from its upstream repository
when Zed installs the development extension.

## Install as a Zed development extension

1. Extract `nftables-zed-extension.zip` somewhere permanent.
2. In Zed, open the Extensions page and choose **Install Dev Extension** (or
   run the `zed: install dev extension` command).
3. Select the extracted `nftables-zed-extension` folder — the folder that
   directly contains `extension.toml`.
4. Reopen an `.nft` or `nftables.conf` file and confirm **nftables** appears in
   the language selector at the bottom of the window.

Zed downloads the WASI SDK when necessary to compile the grammar. If the
grammar fails to build, open `zed: open log` and look for the grammar error.

## Optional file association

If your ruleset has a different `.conf` filename, map it in Zed settings:

```json
{
  "file_types": {
    "nftables": ["my-firewall.conf"]
  }
}
```

`path_suffixes` intentionally avoids claiming every `.conf` file, which could
misidentify unrelated configuration formats.

## Sources checked

- Zed language-extension guide: <https://zed.dev/docs/extensions/languages>
- Zed local-development guide: <https://zed.dev/docs/extensions/developing-extensions>
- Upstream grammar: <https://github.com/hanazuki/tree-sitter-nftables>
