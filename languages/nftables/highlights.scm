; Leaf syntax nodes.
(comment) @comment
(quoted_string) @string
(number) @number
(ipv4_address) @string.special
(ipv6_address) @string.special
(mac_address) @string.special
(timespan) @number
(wildcard) @string.special
(variable_reference) @variable.special
(set_reference) @variable.special
(catchall) @operator

; Names declared by the ruleset.
(chain_declaration name: (identifier) @function)
(set_declaration name: (identifier) @type)
(map_declaration name: (identifier) @type)
(flowtable_declaration name: (identifier) @type)
(counter_declaration name: (identifier) @variable)
(quota_declaration name: (identifier) @variable)
(limit_declaration name: (identifier) @variable)
(synproxy_declaration name: (identifier) @variable)
(define_directive name: (identifier) @variable)
(redefine_directive name: (identifier) @variable)

; Named chain targets.
(verdict_expression target: (identifier) @function)

; Operators and punctuation that carry meaning in nftables expressions.
[
  "=="
  "!="
  "<="
  ">="
  "<"
  ">"
  "="
  "!"
  "&"
  "|"
  "^"
  "<<"
  ">>"
  "+"
  "-"
  "/"
] @operator

[
  "{"
  "}"
  "("
  ")"
  "["
  "]"
  ","
  ";"
  ":"
  "."
] @punctuation.delimiter

; Commands, declarations, and control flow.
[
  "add"
  "replace"
  "create"
  "insert"
  "delete"
  "destroy"
  "get"
  "list"
  "reset"
  "flush"
  "rename"
  "import"
  "export"
  "monitor"
  "describe"
  "include"
  "define"
  "redefine"
  "undefine"
  "table"
  "chain"
  "set"
  "map"
  "rule"
  "element"
  "flowtable"
  "counter"
  "quota"
  "limit"
  "synproxy"
  "tunnel"
  "accept"
  "drop"
  "continue"
  "return"
  "jump"
  "goto"
  "reject"
  "queue"
  "log"
] @keyword

; Packet families, protocols, selectors, and common rule statements.
[
  "ip"
  "ip6"
  "inet"
  "arp"
  "bridge"
  "netdev"
  "ether"
  "vlan"
  "tcp"
  "udp"
  "udplite"
  "icmp"
  "icmpv6"
  "igmp"
  "sctp"
  "dccp"
  "esp"
  "ah"
  "meta"
  "ct"
  "rt"
  "fib"
  "socket"
  "ipsec"
  "numgen"
  "jhash"
  "symhash"
  "snat"
  "dnat"
  "masquerade"
  "redirect"
  "tproxy"
  "dup"
  "fwd"
  "meter"
  "vmap"
  "notrack"
] @type

; Rule and object options.
[
  "hook"
  "priority"
  "policy"
  "type"
  "flags"
  "devices"
  "device"
  "comment"
  "handle"
  "position"
  "index"
  "timeout"
  "expires"
  "gc-interval"
  "auto-merge"
  "size"
  "elements"
  "rate"
  "burst"
  "packets"
  "bytes"
  "prefix"
  "level"
  "group"
  "to"
  "with"
  "state"
  "status"
] @property
