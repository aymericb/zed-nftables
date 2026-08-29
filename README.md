# nftables for Zed

This is a zed langauge extension to add syntax higlighting for the nftables rulesets.

This is entirely vibe coded with Sol, and based on the grammar from [hanazuki/tree-sitter-nftables](https://github.com/hanazuki/tree-sitter-nftables), current pinned to commit `c43e8d3af7e0b1281c8543ffdcfad36183681773`.

## Supported Files

- `*.nft` files automatically.
- Files whose name ends in `nftables.conf`, including the usual
  `/etc/nftables.conf`.


## Install as a Zed development extension

1. In Zed, open the Extensions page and choose **Install Dev Extension**
3. Select the extracted `zed-nftables-extension` folder
4. Reopen an `.nft` or `nftables.conf` file. Confirm **nftables** appears in
   the language selector.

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
## Documentation

- Zed language-extension guide: <https://zed.dev/docs/extensions/languages>
- Zed local-development guide: <https://zed.dev/docs/extensions/developing-extensions>
- Upstream grammar: <https://github.com/hanazuki/tree-sitter-nftables>
