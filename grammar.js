/**
 * @file Grammar for nftables scripts
 * @author Kasumi Hanazuki <kasumi@rollingapple.net>
 * @license GPL-2.0-only
 * @copyright
 *   Copyright (c) 2007-2012 Patrick McHardy <kaber@trash.net>
 *   Copyright (c) 2016 Kasumi Hanazuki <kasumi@rollingapple.net>
 *
 *   This program is free software; you can redistribute it and/or modify
 *   it under the terms of the GNU General Public License version 2 as
 *   published by the Free Software Foundation.
 *
 *   This file is a Tree-sitter port of nftables' Bison grammar.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// scanner.l {string}
const STRING_CORE = "[a-zA-Z_.][a-zA-Z0-9/\\-_.]*";

// scanner.l {string}, except that a lone "." is excluded: flex resolves the
// tie between "." (DOT) and {string} by rule order, which tree-sitter cannot
// express, so the identifier pattern requires a second character when it
// starts with a dot.
const IDENTIFIER_REGEX = /[a-zA-Z_][a-zA-Z0-9/\-_.]*|\.[a-zA-Z0-9/\-_.]+/;

// scanner.l {asteriskstring}: {string}\* | {string}\\\* | \\\* | {string}\\\*{string}
// used for glob-style interface names (e.g. "eth*") via the dev_spec and
// flowtable_expr_member bison rules, which draw on the "string" nonterminal
// (STRING | QUOTED_STRING | ASTERISK_STRING) rather than "identifier"
// (STRING only). Built from the unmodified STRING_CORE (not IDENTIFIER_REGEX):
// unlike a bare identifier, this token never collides with the DOT token, so
// it doesn't need the dot-disambiguation workaround above.
const WILDCARD_REGEX = new RegExp(
  `(?:${STRING_CORE}\\*|${STRING_CORE}\\\\\\*|\\\\\\*|${STRING_CORE}\\\\\\*${STRING_CORE})`,
);

const V4OCT = "(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])";
const V4 = `(?:${V4OCT}\\.){3}${V4OCT}`;

const V6HEX = "[0-9a-fA-F]{1,4}";
const V6TAIL_1 = V6HEX;
const V6TAIL_2 = `(?:${V6HEX}:${V6HEX}|${V4})`;
const V6TAIL_3 = `${V6HEX}:${V6TAIL_2}`;
const V6TAIL_4 = `${V6HEX}:${V6TAIL_3}`;
const V6TAIL_5 = `${V6HEX}:${V6TAIL_4}`;
const V6TAIL_6 = `${V6HEX}:${V6TAIL_5}`;
const V6TAIL_7 = `${V6HEX}:${V6TAIL_6}`;
const V6 = [
  `(?:${V6HEX}|:):${V6TAIL_7}`,
  `(?:${V6HEX}:|:):${V6TAIL_6}`,
  `(?:(?:${V6HEX}:){1,2}|:):${V6TAIL_5}`,
  `(?:(?:${V6HEX}:){1,3}|:):${V6TAIL_4}`,
  `(?:(?:${V6HEX}:){1,4}|:):${V6TAIL_3}`,
  `(?:(?:${V6HEX}:){1,5}|:):${V6TAIL_2}`,
  `(?:(?:${V6HEX}:){1,6}|:):${V6TAIL_1}`,
  `(?:(?:${V6HEX}:){1,7}|:):`,
].join("|");

const IPV4_ADDRESS_LITERAL = new RegExp(V4);
const IPV6_ADDRESS_LITERAL = new RegExp(V6);
const MAC_ADDRESS_LITERAL = /(?:[0-9a-fA-F]{1,2}:){5}[0-9a-fA-F]{1,2}/;

const TIME_D = "(?:[0-9]+d)";
const TIME_H = "(?:[0-9]+h)";
const TIME_M = "(?:[0-9]+m)";
const TIME_S = "(?:[0-9]+s)";
const TIME_MS = "(?:[0-9]+ms)";

const TIME = [
  `${TIME_D}${TIME_H}?${TIME_M}?${TIME_S}?${TIME_MS}?`,
  `${TIME_H}${TIME_M}?${TIME_S}?${TIME_MS}?`,
  `${TIME_M}${TIME_S}?${TIME_MS}?`,
  `${TIME_S}${TIME_MS}?`,
  `${TIME_MS}`,
].join("|");

const TIME_LITERAL = new RegExp(TIME);

// scanner.l keywords defined outside any start condition. All of nft's
// scanner states are inclusive (%s), so these keywords are active in every
// state and bison's {string} pattern can never produce them: they are
// reserved words that can never act as identifiers. (Keywords defined
// inside <SCANSTATE_*> blocks are recognized only in those scanner scopes
// and remain valid identifiers elsewhere; tree-sitter models those as
// contextual keywords.) LAST is excluded from this list because bison's
// "identifier" rule is STRING | LAST, i.e. "last" is explicitly allowed
// where names are expected.
const RESERVED_KEYWORDS = [
  'accept', 'add', 'ah', 'all', 'and', 'arp', 'auto-merge', 'bridge',
  'cgroup', 'chain', 'comment', 'comp', 'constant', 'continue', 'counter',
  'cpu', 'create', 'ct', 'day', 'dccp', 'define', 'delete', 'describe',
  'destroy', 'device', 'devices', 'dnat', 'drop', 'dst', 'dup', 'dynamic',
  'ecn', 'element', 'elements', 'eq', 'esp', 'ether', 'exists', 'expires',
  'export', 'exthdr', 'fib', 'flags', 'flow', 'flowtable', 'flush', 'frag',
  'fwd', 'gc-interval', 'ge', 'geneve', 'get', 'goto', 'gre', 'gretap',
  'gt', 'handle', 'hbh', 'hook', 'hour', 'ibriport', 'ibrname', 'icmp',
  'icmpv6', 'igmp', 'iif', 'iifgroup', 'iifname', 'iiftype', 'import',
  'include', 'index', 'inet', 'insert', 'interval', 'ip', 'ip6', 'ipsec',
  'jhash', 'jump', 'le', 'limit', 'list', 'log', 'lshift', 'lt', 'map',
  'mark', 'masquerade', 'meta', 'meter', 'mh', 'missing', 'monitor', 'ne',
  'netdev', 'nftrace', 'not', 'notrack', 'numgen', 'obriport', 'obrname',
  'offload', 'oif', 'oifgroup', 'oifname', 'oiftype', 'or', 'osf',
  'pkttype', 'policy', 'position', 'priority', 'queue', 'quota', 'random',
  'redefine', 'redirect', 'reject', 'rename', 'replace', 'reset', 'return',
  'rshift', 'rt', 'rt0', 'rt2', 'rtclassid', 'rule', 'ruleset', 'sctp',
  'secmark', 'set', 'size', 'skgid', 'skuid', 'snat', 'socket', 'srh',
  'symhash', 'synproxy', 'table', 'tcp', 'th', 'time', 'timeout', 'tproxy',
  'tunnel', 'type', 'typeof', 'udp', 'udplite', 'undefine', 'update',
  'vlan', 'vmap', 'vni', 'vxlan', 'xor', 'xt',
];

/**
 * content wrapped in a '{' ... '}' pair.
 * @param {RuleOrLiteral[]} content
 */
const braced = (...content) => seq('{', ...content, '}');

/**
 * content wrapped in a '(' ... ')' pair.
 * @param {RuleOrLiteral[]} content
 */
const parenthesized = (...content) => seq('(', ...content, ')');

/**
 * A '{' ... '}' block whose items are separated by statement separators,
 * as used by all *_block rules in the bison grammar.
 * @param {GrammarSymbols<string>} $
 * @param {RuleOrLiteral} item
 */
const block = ($, item) => braced(repeat(choice(
  $._statement_separator,
  seq(item, $._statement_separator),
)));

/**
 * A non-empty comma-separated list of item, as used by the simple *_list
 * rules (e.g. flag lists) in the bison grammar.
 * @param {RuleOrLiteral} item
 */
const comma_separated = item => seq(item, repeat(seq(',', item)));

export default grammar({
  name: "nftables",

  extras: $ => [
    /[ \t]+/,
    /\\\r?\n/, // line continuation
    $.comment,
  ],

  word: $ => $.identifier,

  reserved: {
    global: $ => RESERVED_KEYWORDS,
  },

  rules: {
    source_file: $ => seq(
      repeat(choice(
        $._statement_separator,
        seq($._item, $._statement_separator),
      )),
      optional($._item),
    ),

    _item: $ => choice(
      $._common_directive,
      $._command,
    ),

    // common_block
    include_directive: $ => seq(
      'include',
      field('path', $.quoted_string),
    ),
    define_directive: $ => seq(
      'define',
      field('name', $.identifier),
      '=',
      field('value', $._initializer_expression),
    ),
    redefine_directive: $ => seq(
      'redefine',
      field('name', $.identifier),
      '=',
      field('value', $._initializer_expression),
    ),
    undefine_directive: $ => seq(
      'undefine',
      field('name', $.identifier),
    ),

    // common_block
    _common_directive: $ => choice(
      $.include_directive,
      $.define_directive,
      $.redefine_directive,
      $.undefine_directive,
    ),

    // initializer_expr
    _initializer_expression: $ => choice(
      $._rhs_expression,
      $.comma_list,
      alias($._empty_set, $.set_literal),
      $._negative_number,
    ),
    _empty_set: $ => braced(),
    _negative_number: $ => seq('-', $.number),

    // base_cmd
    _command: $ => choice(
      $.add_command,
      $.replace_command,
      $.create_command,
      $.insert_command,
      $.delete_command,
      $.destroy_command,
      $.get_command,
      $.list_command,
      $.reset_command,
      $.flush_command,
      $.rename_command,
      $.import_command,
      $.export_command,
      $.monitor_command,
      $.describe_command,
    ),

    // base_cmd (ADD add_cmd | /* empty */ add_cmd)
    add_command: $ => seq(optional('add'), choice(
      seq(field('kind', 'table'), $._table_spec, optional($._table_body)),
      seq(field('kind', 'chain'), $._spec, optional($._chain_body)),
      seq(optional(field('kind', 'rule')), $._rule_position, field('rule', $.rule)),
      seq(field('kind', 'set'), $._spec, $._set_body),
      seq(field('kind', 'map'), $._spec, $._map_body),
      seq(field('kind', 'element'), $._spec, field('elements', $.set_literal)),
      seq(field('kind', 'flowtable'), $._spec, $._flowtable_body),
      seq(field('kind', 'counter'), $._spec, optional($._counter_body)),
      seq(field('kind', 'quota'), $._spec, $._quota_body),
      seq('ct', field('kind', 'helper'), $._spec, $._ct_helper_body),
      seq('ct', field('kind', 'timeout'), $._spec, $._ct_timeout_body),
      seq('ct', field('kind', 'expectation'), $._spec, $._ct_expectation_body),
      seq(field('kind', 'limit'), $._spec, $._limit_body),
      seq(field('kind', 'secmark'), $._spec, $._secmark_body),
      seq(field('kind', 'synproxy'), $._spec, $._synproxy_body),
      seq(field('kind', 'tunnel'), $._spec, $._tunnel_body),
    )),

    // REPLACE replace_cmd (RULE ruleid_spec rule)
    replace_command: $ => seq(
      'replace',
      field('kind', 'rule'),
      $._ruleid_spec,
      field('rule', $.rule),
    ),

    // CREATE create_cmd: like add_cmd, but no rule form; counter takes at
    // most an inline config (no block); quota/limit/secmark/synproxy take
    // only the inline config form
    create_command: $ => seq('create', choice(
      seq(field('kind', 'table'), $._table_spec, optional($._table_body)),
      seq(field('kind', 'chain'), $._spec, optional($._chain_body)),
      seq(field('kind', 'set'), $._spec, $._set_body),
      seq(field('kind', 'map'), $._spec, $._map_body),
      seq(field('kind', 'element'), $._spec, field('elements', $.set_literal)),
      seq(field('kind', 'flowtable'), $._spec, $._flowtable_body),
      seq(field('kind', 'counter'), $._spec, optional($._counter_config)),
      seq(field('kind', 'quota'), $._spec, $._quota_spec),
      seq('ct', field('kind', 'helper'), $._spec, $._ct_helper_body),
      seq('ct', field('kind', 'timeout'), $._spec, $._ct_timeout_body),
      seq('ct', field('kind', 'expectation'), $._spec, $._ct_expectation_body),
      seq(field('kind', 'limit'), $._spec, $._limit_spec),
      seq(field('kind', 'secmark'), $._spec, field('context', $.quoted_string)),
      seq(field('kind', 'synproxy'), $._spec, $._synproxy_config),
      seq(field('kind', 'tunnel'), $._spec, $._tunnel_body),
    )),

    // INSERT insert_cmd (RULE rule_position rule)
    insert_command: $ => seq(
      'insert',
      field('kind', 'rule'),
      $._rule_position,
      field('rule', $.rule),
    ),

    // DELETE delete_cmd
    delete_command: $ => seq('delete', choice(
      seq(field('kind', 'table'), $._table_or_id_spec),
      seq(field('kind', 'chain'), $._or_id_spec),
      seq(field('kind', 'chain'), $._spec, $._chain_body),
      seq(field('kind', 'rule'), $._ruleid_spec),
      seq(field('kind', 'set'), $._or_id_spec),
      seq(field('kind', 'map'), $._or_id_spec),
      seq(field('kind', 'element'), $._spec, field('elements', $.set_literal)),
      seq(field('kind', 'flowtable'), $._or_id_spec),
      seq(field('kind', 'flowtable'), $._spec, $._flowtable_body),
      seq(field('kind', 'counter'), $._or_id_spec),
      seq(field('kind', 'quota'), $._or_id_spec),
      seq('ct', field('kind', choice('helper', 'timeout', 'expectation')), $._spec),
      seq(field('kind', 'limit'), $._or_id_spec),
      seq(field('kind', 'secmark'), $._or_id_spec),
      seq(field('kind', 'synproxy'), $._or_id_spec),
      seq(field('kind', 'tunnel'), $._or_id_spec),
    )),

    // DESTROY destroy_cmd: like delete_cmd, but no chain block form and map
    // takes only set_spec (no setid_spec)
    destroy_command: $ => seq('destroy', choice(
      seq(field('kind', 'table'), $._table_or_id_spec),
      seq(field('kind', 'chain'), $._or_id_spec),
      seq(field('kind', 'rule'), $._ruleid_spec),
      seq(field('kind', 'set'), $._or_id_spec),
      seq(field('kind', 'map'), $._spec),
      seq(field('kind', 'element'), $._spec, field('elements', $.set_literal)),
      seq(field('kind', 'flowtable'), $._or_id_spec),
      seq(field('kind', 'flowtable'), $._spec, $._flowtable_body),
      seq(field('kind', 'counter'), $._or_id_spec),
      seq(field('kind', 'quota'), $._or_id_spec),
      seq('ct', field('kind', choice('helper', 'timeout', 'expectation')), $._spec),
      seq(field('kind', 'limit'), $._or_id_spec),
      seq(field('kind', 'secmark'), $._or_id_spec),
      seq(field('kind', 'synproxy'), $._or_id_spec),
      seq(field('kind', 'tunnel'), $._or_id_spec),
    )),

    // GET get_cmd (ELEMENT set_spec set_block_expr)
    get_command: $ => seq(
      'get',
      field('kind', 'element'),
      $._spec,
      field('elements', $.set_literal),
    ),

    // LIST list_cmd (incl. HOOKS basehook_spec)
    list_command: $ => seq('list', choice(
      seq(field('kind', 'table'), $._table_spec),
      seq(field('kind', 'tables'), optional(field('family', $.family))),
      seq(field('kind', 'chain'), $._spec),
      seq(field('kind', 'chains'), optional(field('family', $.family))),
      seq(field('kind', 'sets'), optional($._list_spec)),
      seq(field('kind', 'set'), $._spec),
      seq(field('kind', 'counters'), optional($._list_spec)),
      seq(field('kind', 'counter'), $._spec),
      seq(field('kind', 'quotas'), optional($._list_spec)),
      seq(field('kind', 'quota'), $._spec),
      seq(field('kind', 'limits'), optional($._list_spec)),
      seq(field('kind', 'limit'), $._spec),
      seq(field('kind', 'secmarks'), optional($._list_spec)),
      seq(field('kind', 'secmark'), $._spec),
      seq(field('kind', 'synproxys'), optional($._list_spec)),
      seq(field('kind', 'synproxy'), $._spec),
      seq(field('kind', 'ruleset'), optional(field('family', $.family))),
      seq('flow', field('kind', 'tables'), optional(field('family', $.family))),
      seq('flow', field('kind', 'table'), $._spec),
      seq(field('kind', 'meters'), optional(field('family', $.family))),
      seq(field('kind', 'meter'), $._spec),
      seq(field('kind', 'flowtables'), optional($._list_spec)),
      seq(field('kind', 'flowtable'), $._spec),
      seq(field('kind', 'maps'), optional($._list_spec)),
      seq(field('kind', 'map'), $._spec),
      seq('ct', field('kind', choice('helper', 'timeout', 'expectation')), $._spec),
      seq('ct', field('kind', choice('helpers', 'timeout', 'expectation')), 'table', $._table_spec),
      seq(
        field('kind', 'hooks'),
        optional(field('family', $.family)),
        optional(seq('device', field('device', $.identifier))),
      ),
      seq(field('kind', 'tunnels'), optional($._list_spec)),
      seq(field('kind', 'tunnel'), $._spec),
    )),

    // RESET reset_cmd
    reset_command: $ => seq('reset', choice(
      seq(field('kind', 'counters'), optional($._list_spec)),
      seq(field('kind', 'counter'), $._spec),
      seq(field('kind', 'quotas'), optional($._list_spec)),
      seq(field('kind', 'quota'), $._spec),
      seq(field('kind', 'rules'), optional($._reset_rules_spec)),
      seq(field('kind', 'rule'), $._ruleid_spec),
      seq(field('kind', 'element'), $._spec, field('elements', $.set_literal)),
      seq(field('kind', 'set'), $._spec),
      seq(field('kind', 'map'), $._spec),
    )),

    // reset_cmd's RULES argument: ruleset_spec | list_cmd_spec_table |
    // chain_spec | CHAIN chain_spec
    _reset_rules_spec: $ => choice(
      field('family', $.family),
      seq('table', $._table_spec),
      seq('chain', $._spec),
      seq(
        optional(field('family', $.family)),
        field('table', $.identifier),
        optional(field('name', $.identifier)),
      ),
    ),

    // FLUSH flush_cmd
    flush_command: $ => seq('flush', choice(
      seq(field('kind', 'table'), $._table_spec),
      seq(field('kind', 'chain'), $._spec),
      seq(field('kind', 'set'), $._spec),
      seq(field('kind', 'map'), $._spec),
      seq('flow', field('kind', 'table'), $._spec),
      seq(field('kind', 'meter'), $._spec),
      seq(field('kind', 'ruleset'), optional(field('family', $.family))),
    )),

    // table_block_alloc '{' table_block '}'
    _table_body: $ => block($, $._table_item),

    // chain_block_alloc '{' chain_block '}'
    _chain_body: $ => block($, $._chain_item),

    // set_block_alloc '{' set_block '}'
    _set_body: $ => block($, $._set_item),

    // map_block_alloc '{' map_block '}'
    _map_body: $ => block($, $._map_item),

    // rule_position (chain_spec [position_spec | handle_spec | index_spec])
    _rule_position: $ => seq(
      optional(field('family', $.family)),
      field('table', $.identifier),
      field('chain', $.identifier),
      optional(choice($.handle_spec, $.position_spec, $.index_spec)),
    ),

    // ruleid_spec (chain_spec handle_spec)
    _ruleid_spec: $ => seq(
      optional(field('family', $.family)),
      field('table', $.identifier),
      field('chain', $.identifier),
      $.handle_spec,
    ),

    // handle_spec
    handle_spec: $ => seq('handle', field('handle', $.number)),
    // position_spec
    position_spec: $ => seq('position', field('position', $.number)),
    // index_spec
    index_spec: $ => seq('index', field('index', $.number)),

    // flowtable_block_alloc '{' flowtable_block '}' (standalone add/create;
    // reuses the same item rule as flowtable_declaration's nested block)
    _flowtable_body: $ => block($, $._flowtable_item),

    // counter_config
    _counter_config: $ => seq(
      'packets', field('packets', $.number), 'bytes', field('bytes', $.number),
    ),

    // counter_config | '{' counter_block '}' (standalone add; the bare
    // "no body" alternative of add_cmd's COUNTER production is covered
    // by add_cmd's optional() around this rule)
    _counter_body: $ => choice(
      $._counter_config,
      block($, $._counter_item),
    ),

    // quota_config | '{' quota_block '}'
    _quota_body: $ => choice(
      $._quota_spec,
      block($, $._quota_config_item),
    ),

    // limit_config | '{' limit_block '}'
    _limit_body: $ => choice(
      $._limit_spec,
      block($, $._limit_config_item),
    ),

    // secmark_config | '{' secmark_block '}'
    _secmark_body: $ => choice(
      field('context', $.quoted_string),
      block($, $._secmark_config_item),
    ),

    // synproxy_config | '{' synproxy_block '}'
    _synproxy_body: $ => choice(
      $._synproxy_config,
      braced(repeat(choice(
        $._statement_separator,
        $._synproxy_config,
        seq(choice($.comment_property, $._common_directive), $._statement_separator),
      ))),
    ),

    // '{' tunnel_block '}' (no inline tunnel_config form in bison)
    _tunnel_body: $ => block($, $._tunnel_item),

    // '{' ct_helper_block '}' (no inline form in bison)
    _ct_helper_body: $ => block($, $._ct_helper_item),

    // '{' ct_timeout_block '}' (no inline form in bison)
    _ct_timeout_body: $ => block($, $._ct_timeout_item),

    // '{' ct_expect_block '}' (no inline form in bison)
    _ct_expectation_body: $ => block($, $._ct_expectation_item),

    // table_spec (family_spec identifier)
    _table_spec: $ => seq(
      optional(field('family', $.family)),
      field('name', $.identifier),
    ),

    // table_spec | tableid_spec (table_or_id_spec)
    _table_or_id_spec: $ => seq(
      optional(field('family', $.family)),
      choice(
        field('name', $.identifier),
        $.handle_spec,
      ),
    ),

    // chain_spec, set_spec, obj_spec, flowtable_spec (table_spec identifier)
    _spec: $ => seq(
      optional(field('family', $.family)),
      field('table', $.identifier),
      field('name', $.identifier),
    ),

    // chainid_spec, setid_spec, objid_spec, flowtableid_spec
    // (table_spec HANDLE NUM)
    _id_spec: $ => seq(
      optional(field('family', $.family)),
      field('table', $.identifier),
      $.handle_spec,
    ),

    // chain_or_id_spec, set_or_id_spec, obj_or_id_spec
    _or_id_spec: $ => choice($._spec, $._id_spec),

    // list_cmd_spec_table, list_cmd_spec_any (after a plural object kind;
    // its empty ruleset_spec alternative is covered by the optional() at
    // the use sites)
    _list_spec: $ => choice(
      field('family', $.family),
      seq('table', $._table_spec),
      $._table_spec,
    ),

    // rename_cmd (CHAIN chain_spec identifier)
    rename_command: $ => seq(
      'rename', 'chain',
      optional(field('family', $.family)),
      field('table', $.identifier),
      field('chain', $.identifier),
      field('new_name', $.identifier),
    ),

    // IMPORT import_cmd ([RULESET] markup_format)
    import_command: $ => seq(
      'import',
      optional('ruleset'),
      field('format', $._markup_format),
    ),

    // EXPORT export_cmd ([RULESET] markup_format)
    export_command: $ => seq(
      'export',
      optional('ruleset'),
      field('format', $._markup_format),
    ),

    // markup_format
    _markup_format: $ => choice('xml', 'json', seq('vm', 'json')),

    // monitor_cmd
    monitor_command: $ => seq(
      'monitor',
      optional(field('event', $.identifier)), // an unvalidated STRING ("new"/"destroy")
      optional(field('object', choice('tables', 'chains', 'sets', 'rules', 'elements', 'ruleset', 'trace'))),
      optional(field('format', $._markup_format)),
    ),

    // describe_cmd (primary_expr)
    describe_command: $ => seq(
      'describe',
      field('target', $._primary_expression),
    ),

    // family_spec_explicit
    family: $ => choice('ip', 'ip6', 'inet', 'arp', 'bridge', 'netdev'),

    // table_block
    _table_item: $ => choice(
      $.comment_property,
      $._table_options,
      $.chain_declaration,
      $.set_declaration,
      $.map_declaration,
      $.counter_declaration,
      $.flowtable_declaration,
      $.quota_declaration,
      $.limit_declaration,
      $.secmark_declaration,
      $.synproxy_declaration,
      $.tunnel_declaration,
      $.ct_helper_declaration,
      $.ct_timeout_declaration,
      $.ct_expectation_declaration,
      $._common_directive,
    ),

    // comment_spec
    comment_property: $ => seq(
      'comment',
      field('value', $.quoted_string),
    ),

    // table_options (FLAGS table_flags)
    _table_options: $ => field('flags', seq(
      'flags',
      $._table_flag_list,
    )),

    // table_flags
    _table_flag_list: $ => comma_separated($.table_flag),

    // table_flag
    table_flag: $ => choice('dormant', 'owner', 'persist'),

    // table_block (COUNTER obj_identifier '{' counter_block '}')
    counter_declaration: $ => seq(
      'counter',
      field('name', $.identifier),
      block($, $._counter_item),
    ),

    // table_block (FLOWTABLE flowtable_identifier '{' flowtable_block '}')
    flowtable_declaration: $ => seq(
      'flowtable',
      field('name', $.identifier),
      block($, $._flowtable_item),
    ),

    // flowtable_block
    _flowtable_item: $ => choice(
      seq('hook', field('hook', $.identifier), 'priority', field('priority', $._priority_value)),
      seq('devices', '=', field('devices', $.flowtable_expr)),
      'counter',
      seq('flags', 'offload'),
      $.comment_property,
      $._common_directive,
    ),

    // flowtable_expr, flowtable_list_expr
    flowtable_expr: $ => choice(
      braced(
        optional($._newline),
        optional(seq(
          field('members', $._flowtable_member),
          repeat(seq(',', optional($._newline), field('members', $._flowtable_member))),
          optional(','),
        )),
        optional($._newline),
      ),
      $.variable_reference,
    ),

    // flowtable_expr_member
    _flowtable_member: $ => choice($.identifier, $.quoted_string, $.wildcard, $.variable_reference),

    // table_block (QUOTA obj_identifier '{' quota_block '}')
    quota_declaration: $ => seq(
      'quota',
      field('name', $.identifier),
      block($, $._quota_config_item),
    ),

    // quota_block, quota_config
    _quota_config_item: $ => choice(
      $._quota_spec,
      $.comment_property,
      $._common_directive,
    ),

    // table_block (LIMIT obj_identifier '{' limit_block '}')
    limit_declaration: $ => seq(
      'limit',
      field('name', $.identifier),
      block($, $._limit_config_item),
    ),

    // limit_block, limit_config
    _limit_config_item: $ => choice(
      $._limit_spec,
      $.comment_property,
      $._common_directive,
    ),

    // table_block (SECMARK obj_identifier '{' secmark_block '}')
    secmark_declaration: $ => seq(
      'secmark',
      field('name', $.identifier),
      block($, $._secmark_config_item),
    ),

    // secmark_block, secmark_config
    _secmark_config_item: $ => choice(
      field('context', $.quoted_string),
      $.comment_property,
      $._common_directive,
    ),

    // table_block (SYNPROXY obj_identifier '{' synproxy_block '}')
    synproxy_declaration: $ => seq(
      'synproxy',
      field('name', $.identifier),
      braced(repeat(choice(
        $._statement_separator,
        $._synproxy_config,
        seq(choice($.comment_property, $._common_directive), $._statement_separator),
      ))),
    ),

    // synproxy_config
    _synproxy_config: $ => seq(
      'mss', field('mss', $.number),
      choice(
        seq('wscale', field('wscale', $.number), optional(field('flags', $._synproxy_flags))),
        seq($._statement_separator, 'wscale', field('wscale', $.number),
          $._statement_separator, optional(field('flags', $._synproxy_flags))),
      ),
    ),

    // synproxy_ts, synproxy_sack
    _synproxy_flags: $ => choice(
      seq(alias('timestamp', $.synproxy_timestamp), optional(alias('sack-perm', $.synproxy_sack_perm))),
      alias('sack-perm', $.synproxy_sack_perm),
    ),

    // table_block (TUNNEL obj_identifier '{' tunnel_block '}')
    tunnel_declaration: $ => seq(
      'tunnel',
      field('name', $.identifier),
      block($, $._tunnel_item),
    ),

    // tunnel_block, tunnel_config
    _tunnel_item: $ => choice(
      seq('id', field('id', $.number)),
      seq('ip', field('field', choice('saddr', 'daddr')), field('address', $._symbol_expression)),
      seq('ip6', field('field', choice('saddr', 'daddr')), field('address', $._symbol_expression)),
      seq('sport', field('sport', $.number)),
      seq('dport', field('dport', $.number)),
      seq('ttl', field('ttl', $.number)),
      seq('tos', field('tos', $.number)),
      seq('erspan', block($, $._erspan_item)),
      seq('vxlan', block($, $._vxlan_item)),
      seq('geneve', block($, $._geneve_item)),
      $.comment_property,
      $._common_directive,
    ),

    // erspan_block, erspan_config
    _erspan_item: $ => choice(
      seq('version', field('version', $.number)),
      seq('index', field('index', $.number)),
      seq('direction', field('direction', choice('ingress', 'egress'))),
      seq('id', field('id', $.number)),
      $._common_directive,
    ),

    // vxlan_block, vxlan_config
    _vxlan_item: $ => choice(
      seq('gbp', field('gbp', $.number)),
      $._common_directive,
    ),

    // geneve_block, geneve_config
    _geneve_item: $ => choice(
      seq(
        'class', field('class', $.number),
        'opt-type', field('opt_type', $.number),
        'data', field('data', $._symbol_expression),
      ),
      $._common_directive,
    ),

    // table_block (CT HELPER obj_identifier '{' ct_helper_block '}')
    ct_helper_declaration: $ => seq(
      'ct', 'helper',
      field('name', $.identifier),
      block($, $._ct_helper_item),
    ),

    // ct_helper_block, ct_helper_config
    _ct_helper_item: $ => choice(
      seq('type', field('type', $.quoted_string), 'protocol', field('protocol', choice('tcp', 'udp'))),
      seq('l3proto', field('l3protocol', $.family)),
      $.comment_property,
      $._common_directive,
    ),

    // table_block (CT TIMEOUT obj_identifier '{' ct_timeout_block '}')
    ct_timeout_declaration: $ => seq(
      'ct', 'timeout',
      field('name', $.identifier),
      block($, $._ct_timeout_item),
    ),

    // ct_timeout_block, ct_timeout_config
    _ct_timeout_item: $ => choice(
      seq('protocol', field('protocol', choice('tcp', 'udp'))),
      seq('l3proto', field('l3protocol', $.family)),
      seq('policy', '=', braced(field('states', $._ct_timeout_state_list))),
      $.comment_property,
      $._common_directive,
    ),

    // timeout_states
    _ct_timeout_state_list: $ => seq(
      $.ct_timeout_state,
      repeat(seq(',', optional($._newline), $.ct_timeout_state)),
      optional(','),
    ),

    // timeout_state
    ct_timeout_state: $ => seq(
      field('state', $.identifier), ':', field('value', choice($.number, $.timespan)),
    ),

    // table_block (CT EXPECTATION obj_identifier '{' ct_expect_block '}')
    ct_expectation_declaration: $ => seq(
      'ct', 'expectation',
      field('name', $.identifier),
      block($, $._ct_expectation_item),
    ),

    // ct_expect_block, ct_expect_config
    _ct_expectation_item: $ => choice(
      seq('protocol', field('protocol', choice('tcp', 'udp'))),
      seq('dport', field('dport', $.number)),
      seq('timeout', field('timeout', $.timespan)),
      seq('size', field('size', $.number)),
      seq('l3proto', field('l3protocol', $.family)),
      $.comment_property,
      $._common_directive,
    ),

    // counter_block, counter_config
    _counter_item: $ => choice(
      seq('packets', field('packets', $.number), 'bytes', field('bytes', $.number)),
      $.comment_property,
      $._common_directive,
    ),

    // table_block (CHAIN chain_identifier '{' chain_block '}')
    chain_declaration: $ => seq(
      'chain',
      field('name', $.identifier),
      block($, $._chain_item),
    ),

    // chain_block
    _chain_item: $ => choice(
      $.hook_spec,
      $.policy_spec,
      $.flags_spec,
      seq('devices', '=', field('devices', $.flowtable_expr)),
      $.comment_property,
      $.rule,
      $._common_directive,
    ),

    // flags_spec
    flags_spec: $ => seq('flags', 'offload'),

    // hook_spec, dev_spec
    hook_spec: $ => seq(
      'type', field('type', $.identifier),
      'hook', field('hook', $.identifier),
      optional(choice(
        seq('device', field('device', choice($.identifier, $.quoted_string, $.wildcard, $.variable_reference))),
        seq('devices', '=', field('devices', $.flowtable_expr)),
      )),
      'priority', field('priority', $._priority_value),
    ),

    // prio_spec, extended_prio_spec, extended_prio_name, int_num
    _priority_value: $ => choice(
      $.number,
      $._negative_number,
      $.identifier,
      seq($.identifier, '+', $.number),
      seq($.identifier, '-', $.number),
    ),

    // policy_spec, chain_policy, policy_expr
    policy_spec: $ => seq(
      'policy',
      field('policy', choice('accept', 'drop', $.variable_reference)),
    ),

    // table_block (SET set_identifier '{' set_block '}')
    set_declaration: $ => seq(
      'set',
      field('name', $.identifier),
      block($, $._set_item),
    ),

    // set_block, typeof_key_expr, set_mechanism, stateful_stmt_list
    _set_item: $ => choice(
      seq('type', field('type', $._type_expression)),
      seq('typeof', field('typeof', $._typeof_expression)),
      seq('flags', field('flags', $._set_flag_list)),
      seq('timeout', field('timeout', $._symbol_expression)),
      seq('gc-interval', field('gc_interval', $._symbol_expression)),
      seq('elements', '=', field('elements', choice($.set_literal, $.variable_reference))),
      seq('size', field('size', $.number)),
      seq('policy', field('policy', choice('performance', 'memory'))),
      'auto-merge',
      repeat1($._stateful_statement),
      $.comment_property,
      $._common_directive,
    ),

    // table_block (MAP set_identifier '{' map_block '}')
    map_declaration: $ => seq(
      'map',
      field('name', $.identifier),
      block($, $._map_item),
    ),

    // map_block, typeof_key_expr, map_block_data_interval, set_mechanism,
    // stateful_stmt_list
    _map_item: $ => choice(
      seq(
        'type', field('key_type', $._type_expression), ':',
        optional('interval'), field('value_type', $._map_value_kind),
      ),
      seq(
        'typeof', field('key_typeof', $._typeof_expression), ':',
        // typeof_data_expr | map_block_obj_typeof
        field('value_typeof', choice(
          seq(optional('interval'), $._typeof_expression),
          'verdict', 'queue',
          'counter', 'quota', 'limit', 'secmark', 'synproxy',
          seq('ct', choice('timeout', 'expectation')),
        )),
      ),
      seq('flags', field('flags', $._set_flag_list)),
      seq('timeout', field('timeout', $._symbol_expression)),
      seq('gc-interval', field('gc_interval', $._symbol_expression)),
      seq('elements', '=', field('elements', choice($.set_literal, $.variable_reference))),
      seq('size', field('size', $.number)),
      seq('policy', field('policy', choice('performance', 'memory'))),
      'auto-merge',
      repeat1($._stateful_statement),
      $.comment_property,
      $._common_directive,
    ),

    // data_type_expr, map_block_obj_type, ct_obj_type_map
    _map_value_kind: $ => choice(
      $._type_expression,
      'counter', 'quota', 'limit', 'secmark', 'synproxy',
      seq('ct', choice('timeout', 'expectation')),
    ),

    // data_type_expr
    _type_expression: $ => seq($._type_atom, repeat(seq('.', $._type_atom))),

    // data_type_atom_expr, type_identifier
    _type_atom: $ => choice(
      alias($.identifier, $.type_identifier),
      alias(choice('mark', 'ecn', 'time'), $.type_identifier),
    ),

    // typeof_expr, primary_typeof_expr
    _typeof_expression: $ => choice(
      $._selector_expression,
      alias($._typeof_concat, $.concat_expression),
    ),

    // typeof_expr (DOT recursion), typeof_verdict_expr
    _typeof_concat: $ => seq(
      $._selector_expression,
      repeat1(seq('.', $._selector_expression)),
    ),

    // set_flag_list
    _set_flag_list: $ => comma_separated($.set_flag),

    // set_flag
    set_flag: $ => choice('constant', 'interval', 'timeout', 'dynamic'),

    // rule, rule_alloc, stmt_list, comment_spec
    rule: $ => seq(
      repeat1($._statement),
      optional(seq('comment', field('comment', $.quoted_string))),
    ),

    // stmt
    _statement: $ => choice(
      $.verdict_statement,
      $.chain_statement,
      $.counter_statement,
      $.log_statement,
      $.limit_statement,
      $.quota_statement,
      $.connlimit_statement,
      $.last_statement,
      $.nat_statement,
      $.masquerade_statement,
      $.redirect_statement,
      $.meta_statement,
      $.ct_statement,
      $.payload_statement,
      $.queue_statement,
      $.reject_statement,
      $.dup_statement,
      $.fwd_statement,
      $.synproxy_statement,
      $.tproxy_statement,
      $.objref_statement,
      $.meter_statement,
      $.set_statement,
      $.map_statement,
      $.optstrip_statement,
      $.xt_statement,
      $.match_statement,
    ),

    // verdict_stmt (verdict_expr | verdict_map_stmt)
    verdict_statement: $ => choice(
      $.verdict_expression,
      $.vmap_expression,
    ),

    // verdict_expr
    verdict_expression: $ => choice(
      'accept',
      'drop',
      'continue',
      'return',
      seq('jump', field('target', $._verdict_target)),
      seq('goto', field('target', $._verdict_target)),
    ),

    // chain_expr
    _verdict_target: $ => choice($.identifier, $.variable_reference),

    // verdict_map_stmt (concat_expr VMAP verdict_map_expr)
    vmap_expression: $ => seq(
      field('key', $._concat_expression),
      'vmap',
      field('map', $._vmap_target),
    ),

    // verdict_map_expr ('{' verdict_map_list_expr '}' | set_ref_expr)
    _vmap_target: $ => choice($.set_reference, $.variable_reference, $.vmap_literal),

    // verdict_map_expr, verdict_map_list_expr
    vmap_literal: $ => braced(
      optional($._newline),
      $.vmap_pair,
      optional($._newline),
      repeat(seq(',', optional($._newline), $.vmap_pair, optional($._newline))),
      optional(seq(',', optional($._newline))),
    ),

    // verdict_map_list_member_expr (set_elem_expr COLON verdict_expr)
    vmap_pair: $ => seq(
      field('key', choice($.set_elem, $._set_elem_key)),
      ':',
      field('verdict', $.verdict_expression),
    ),

    // chain_stmt, chain_stmt_type, subchain_block
    chain_statement: $ => seq(
      field('kind', choice('jump', 'goto')),
      block($, $.rule),
    ),

    // stateful_stmt
    _stateful_statement: $ => choice(
      $.counter_statement,
      $.limit_statement,
      $.quota_statement,
      $.connlimit_statement,
      $.last_statement,
    ),

    // set_elem_option, set_elem_expr_option
    _set_elem_option: $ => choice(
      seq('timeout', field('timeout', $._symbol_expression)),
      seq('expires', field('expires', $._symbol_expression)),
      $.comment_property,
    ),

    // quota_stmt
    quota_statement: $ => seq('quota', $._quota_spec),

    // quota_args, quota_config (quota_mode NUM quota_unit quota_used)
    _quota_spec: $ => seq(
      optional(choice('over', 'until')),
      field('quota', $.number),
      field('unit', choice('bytes', $.identifier)),
      optional(seq(
        'used',
        field('used', $.number),
        field('used_unit', choice('bytes', $.identifier)),
      )),
    ),

    // connlimit_stmt, ct_limit_stmt_alloc, ct_limit_args
    connlimit_statement: $ => seq(
      'ct', 'count',
      choice(
        field('count', $.number),
        seq('over', field('count', $.number)),
      ),
    ),

    // last_stmt, last_stmt_alloc, last_args
    last_statement: $ => seq(
      'last',
      optional(seq('used', field('used', choice('never', $.timespan)))),
    ),

    // counter_stmt, counter_stmt_alloc, counter_args, counter_arg
    counter_statement: $ => seq(
      'counter',
      optional(seq('packets', field('packets', $.number), 'bytes', field('bytes', $.number))),
    ),

    // log_stmt, log_stmt_alloc, log_args
    log_statement: $ => seq('log', repeat($._log_arg)),

    // log_arg, level_type
    _log_arg: $ => choice(
      seq('prefix', field('prefix', choice($.identifier, $.quoted_string))),
      seq('level', field('level', $.identifier)),
      seq('group', field('group', $.number)),
      seq('snaplen', field('snaplen', $.number)),
      seq('queue-threshold', field('queue_threshold', $.number)),
      seq('flags', field('flags', $.log_flags)),
    ),

    // log_flags, log_flags_tcp
    log_flags: $ => choice(
      seq('tcp', $._log_flag_tcp, repeat(seq(',', $._log_flag_tcp))),
      seq('ip', 'options'),
      'skuid',
      'ether',
      'all',
    ),

    // log_flag_tcp
    _log_flag_tcp: $ => choice('sequence', 'options'),

    // limit_stmt, limit_stmt_alloc
    limit_statement: $ => seq('limit', $._limit_spec),

    // limit_args (limit_mode limit_rate_pkts limit_burst_pkts |
    // limit_mode limit_rate_bytes limit_burst_bytes)
    _limit_spec: $ => seq(
      'rate',
      optional(choice('over', 'until')),
      choice(
        // limit_rate_pkts, limit_burst_pkts
        seq(
          field('rate', $.number),
          '/',
          field('unit', choice('second', 'minute', 'hour', 'day', 'week')),
          optional(seq('burst', field('burst', $.number), 'packets')),
        ),
        // limit_rate_bytes, limit_burst_bytes (limit_bytes)
        seq(
          $._limit_rate_bytes,
          optional(seq(
            'burst',
            field('burst', $.number),
            field('burst_unit', choice('bytes', $.identifier)),
          )),
        ),
      ),
    ),

    // limit_rate_bytes
    _limit_rate_bytes: $ => choice(
      // NUM STRING, e.g. "1 mbytes/second" lexes as a single compound
      // identifier since the unit and time_unit are joined by '/' without
      // surrounding whitespace.
      seq(field('rate', $.number), field('unit', $.identifier)),
      // limit_bytes SLASH time_unit, e.g. "512 kbytes / second"
      seq(
        field('rate', $.number),
        field('byte_unit', choice('bytes', $.identifier)),
        '/',
        field('unit', choice('second', 'minute', 'hour', 'day', 'week')),
      ),
    ),

    // nat_stmt, nat_stmt_alloc, nat_stmt_args, nf_key_proto
    nat_statement: $ => seq(
      field('kind', choice('snat', 'dnat')),
      choice(
        // stmt_expr [: stmt_expr] (no 'to', no family)
        seq(
          field('address', $._stmt_expression),
          optional(seq(':', field('port', $._stmt_expression))),
        ),
        // : stmt_expr (port only; no 'to', no family)
        seq(':', field('port', $._stmt_expression)),
        // [family] to stmt_expr [: stmt_expr]
        seq(
          optional(field('family', choice('ip', 'ip6'))),
          'to',
          field('address', $._stmt_expression),
          optional(seq(':', field('port', $._stmt_expression))),
        ),
        // to : stmt_expr (port only; bison has no family variant of this form)
        seq('to', ':', field('port', $._stmt_expression)),
        seq(
          field('family', choice('ip', 'ip6')),
          'addr', '.', 'port', 'to',
          field('map', $._stmt_expression),
        ),
        seq(
          optional(field('family', choice('ip', 'ip6'))),
          'interval', 'to',
          field('address', $._stmt_expression),
        ),
        seq(
          optional(field('family', choice('ip', 'ip6'))),
          'prefix', 'to',
          field('address', $._stmt_expression),
        ),
      ),
      optional(field('flags', $._nat_flag_list)),
    ),

    // masq_stmt, masq_stmt_alloc, masq_stmt_args
    masquerade_statement: $ => seq(
      'masquerade',
      optional(choice(
        seq('to', ':', field('port', $._stmt_expression), optional(field('flags', $._nat_flag_list))),
        field('flags', $._nat_flag_list),
      )),
    ),

    // redir_stmt, redir_stmt_alloc, redir_stmt_arg
    redirect_statement: $ => seq(
      'redirect',
      optional(choice(
        seq('to', optional(':'), field('port', $._stmt_expression), optional(field('flags', $._nat_flag_list))),
        field('flags', $._nat_flag_list),
      )),
    ),

    // nf_nat_flags
    _nat_flag_list: $ => comma_separated($.nat_flag),

    // nf_nat_flag
    nat_flag: $ => choice('random', 'fully-random', 'persistent'),

    // meta_stmt
    meta_statement: $ => choice(
      seq('meta', field('key', choice($._meta_key, $.identifier)), 'set', field('value', $._stmt_expression)),
      seq(field('key', $._meta_key_unqualified), 'set', field('value', $._stmt_expression)),
      'notrack',
      seq('flow', choice('offload', 'add'), field('flowtable', $.set_reference)),
    ),

    // ct_stmt
    ct_statement: $ => choice(
      seq('ct', field('key', $._ct_key), 'set', field('value', $._stmt_expression)),
      seq(
        'ct',
        field('direction', choice('original', 'reply')),
        field('key', choice('bytes', 'packets', 'avgpkt', 'zone')),
        'set',
        field('value', $._stmt_expression),
      ),
    ),

    // payload_stmt
    payload_statement: $ => seq(
      field('field', $.payload_expression),
      'set',
      field('value', $._stmt_expression),
    ),

    // queue_stmt, queue_stmt_compat, queue_stmt_alloc, queue_stmt_args
    queue_statement: $ => choice(
      seq('queue', repeat($._queue_arg)),
      seq('queue', 'to', field('to', $._queue_stmt_expression)),
      seq('queue', 'flags', field('flags', $._queue_flag_list), 'to', field('to', $._queue_stmt_expression)),
      seq('queue', 'flags', field('flags', $._queue_flag_list), 'num', field('num', $._queue_stmt_expression_simple)),
    ),

    // queue_stmt_arg
    _queue_arg: $ => choice(
      seq('num', field('num', $._queue_stmt_expression_simple)),
      field('flags', $._queue_flag_list),
    ),

    // queue_stmt_expr_simple
    _queue_stmt_expression_simple: $ => choice(
      $._queue_expr,
      alias($._queue_range, $.range_expression),
    ),

    // queue_expr (variable_expr | integer_expr)
    _queue_expr: $ => choice($.number, $.variable_reference),

    // queue_stmt_expr_simple (queue_expr DASH queue_expr)
    _queue_range: $ => seq(
      field('from', $._queue_expr),
      '-',
      field('to', $._queue_expr),
    ),

    // queue_stmt_expr (numgen_expr | hash_expr | map_expr |
    // queue_stmt_expr_simple)
    _queue_stmt_expression: $ => choice(
      $.numgen_expression,
      $.hash_expression,
      alias($._map_lhs, $.map_expression),
      $._queue_stmt_expression_simple,
    ),

    // queue_stmt_flags
    _queue_flag_list: $ => comma_separated($.queue_flag),

    // queue_stmt_flag
    queue_flag: $ => choice('bypass', 'fanout'),

    // reject_stmt, reject_stmt_alloc, reject_opts, reject_with_expr
    reject_statement: $ => seq(
      'reject',
      optional(choice(
        seq(
          'with',
          field('protocol', choice('icmp', 'icmpv6', 'icmpx')),
          optional('type'),
          field('type', choice($.identifier, $.quoted_string, $.number)),
        ),
        seq('with', 'tcp', 'reset'),
      )),
    ),

    // dup_stmt
    dup_statement: $ => seq(
      'dup', 'to', field('address', $._stmt_expression),
      optional(seq('device', field('device', $._stmt_expression))),
    ),

    // fwd_stmt, nf_key_proto
    fwd_statement: $ => choice(
      seq('fwd', 'to', field('address', $._stmt_expression)),
      seq(
        'fwd',
        field('family', choice('ip', 'ip6')),
        'to', field('address', $._stmt_expression),
        'device', field('device', $._stmt_expression),
      ),
    ),

    // synproxy_stmt, synproxy_stmt_alloc, synproxy_args
    synproxy_statement: $ => seq('synproxy', repeat($._synproxy_arg)),

    // synproxy_arg, synproxy_config
    _synproxy_arg: $ => choice(
      seq('mss', field('mss', $.number)),
      seq('wscale', field('wscale', $.number)),
      field('flags', alias('timestamp', $.synproxy_timestamp)),
      field('flags', alias('sack-perm', $.synproxy_sack_perm)),
    ),

    // tproxy_stmt, nf_key_proto
    tproxy_statement: $ => seq(
      'tproxy',
      optional(field('family', choice('ip', 'ip6'))),
      'to',
      choice(
        seq(
          field('address', $._stmt_expression),
          optional(seq(':', field('port', $._stmt_expression))),
        ),
        seq(':', field('port', $._stmt_expression)),
      ),
    ),

    // objref_stmt (objref_stmt_counter, objref_stmt_limit, objref_stmt_quota,
    // objref_stmt_synproxy, objref_stmt_tunnel, objref_stmt_ct)
    objref_statement: $ => choice(
      seq(
        field('kind', choice('counter', 'limit', 'quota', 'synproxy', 'tunnel')),
        'name',
        field('name', $._stmt_expression),
      ),
      seq('ct', field('kind', choice('timeout', 'expectation')), 'set', field('name', $._stmt_expression)),
    ),

    // optstrip_stmt
    optstrip_statement: $ => seq('reset', 'tcp', 'option', field('kind', $._tcp_hdr_option_kind)),

    // tcp_hdr_option_type, tcp_hdr_option_sack
    _tcp_hdr_option_kind: $ => choice(
      'echo', 'eol', 'fastopen', 'md5sig', 'mptcp', 'mss', 'nop', 'noop',
      'sack-permitted', 'sack-perm', 'sack', 'sack0', 'sack1', 'sack2', 'sack3',
      'timestamp', 'window', $.number,
    ),

    // xt_stmt
    xt_statement: $ => seq('xt', field('name', $._symbol_expression), field('value', $._symbol_expression)),

    // meter_stmt, meter_key_expr, meter_key_expr_alloc, set_elem_options
    meter_statement: $ => seq(
      'meter',
      field('name', $.identifier),
      optional(seq('size', field('size', $.number))),
      braced(
        field('key', $._concat_expression),
        repeat($._set_elem_option),
        field('body', $._statement),
      ),
    ),

    // set_stmt, set_stmt_op, set_elem_expr_stmt, set_elem_expr_stmt_alloc,
    // stateful_stmt_list
    set_statement: $ => choice(
      seq(
        'set',
        field('op', choice('add', 'update', 'delete')),
        field('key', $._concat_expression),
        repeat($._set_elem_option),
        field('set', $._set_ref),
      ),
      seq(
        field('op', choice('add', 'update', 'delete')),
        field('set', $._set_ref),
        braced(
          field('key', $._concat_expression),
          repeat($._set_elem_option),
          repeat($._stateful_statement),
        ),
      ),
    ),

    // set_ref_expr (set_ref_symbol_expr | variable_expr)
    _set_ref: $ => choice($.set_reference, $.variable_reference),

    // map_stmt, set_stmt_op, set_elem_expr_stmt, stateful_stmt_list
    map_statement: $ => seq(
      field('op', choice('add', 'update', 'delete')),
      field('map', $._set_ref),
      braced(
        field('key', $._concat_expression),
        repeat($._set_elem_option),
        repeat($._stateful_statement),
        ':',
        field('value', $._concat_expression),
        repeat($._set_elem_option),
      ),
    ),

    // match_stmt, relational_expr
    match_statement: $ => seq(
      field('left', $._expression),
      optional(field('op', $.relational_operator)),
      field('right', choice(
        $._rhs_expression,
        $.comma_list,
        alias($._flagcmp, $.flagcmp_expression),
      )),
    ),

    // relational_expr ((basic_rhs_expr | list_rhs_expr) SLASH list_rhs_expr):
    // "tcp flags syn,ack / syn,ack,fin" style value/mask lists
    _flagcmp: $ => seq(
      field('value', choice($._basic_rhs_expression, $.comma_list)),
      '/',
      field('mask', $.comma_list),
    ),

    // relational_op
    relational_operator: $ => choice(
      '==', '!=', '<=', '>=', '<', '>',
      'eq', 'ne', 'le', 'ge', 'lt', 'gt',
      '!', 'not',
    ),

    // Expression ladders, mirroring parser_bison.y.
    //
    // Bison has three parallel precedence ladders:
    //   1. expr / basic_expr / concat_expr:       relational LHS, vmap and
    //      meter keys (selectors, symbols, parens).
    //   2. rhs_expr / basic_rhs_expr / concat_rhs_expr: relational RHS, set
    //      elements, map values (symbols only, multiton, set refs).
    //   3. stmt_expr / basic_stmt_expr / concat_stmt_expr: statement
    //      arguments like nat/dup/fwd targets and `... set <expr>`.
    // Each ladder stacks shift < and < xor < or, like the C operator
    // hierarchy, with right operands drawn one level down (binops in the
    // LHS ladder draw their right operands from the RHS ladder).

    // ---- LHS ladder (expr) ----

    // primary_expr (symbol_expr | integer_expr | selector_expr |
    // '(' basic_expr ')')
    _primary_expression: $ => choice(
      $._symbol_expression,
      $._selector_expression,
      parenthesized($._basic_expression),
    ),

    // shift_expr (shift_expr LSHIFT/RSHIFT primary_rhs_expr)
    _shift_binop: $ => seq(
      field('left', $._shift_expression),
      field('operator', choice('<<', 'lshift', '>>', 'rshift')),
      field('right', $._primary_rhs_expression),
    ),

    // shift_expr
    _shift_expression: $ => choice(
      $._primary_expression,
      alias($._shift_binop, $.binary_expression),
    ),

    // and_expr (and_expr AMPERSAND shift_rhs_expr)
    _and_binop: $ => seq(
      field('left', $._and_expression),
      field('operator', choice('&', 'and')),
      field('right', $._shift_rhs_expression),
    ),

    // and_expr
    _and_expression: $ => choice(
      $._shift_expression,
      alias($._and_binop, $.binary_expression),
    ),

    // exclusive_or_expr (exclusive_or_expr CARET and_rhs_expr)
    _xor_binop: $ => seq(
      field('left', $._xor_expression),
      field('operator', choice('^', 'xor')),
      field('right', $._and_rhs_expression),
    ),

    // exclusive_or_expr
    _xor_expression: $ => choice(
      $._and_expression,
      alias($._xor_binop, $.binary_expression),
    ),

    // inclusive_or_expr (inclusive_or_expr '|' exclusive_or_rhs_expr)
    _or_binop: $ => seq(
      field('left', $._basic_expression),
      field('operator', choice('|', 'or')),
      field('right', $._xor_rhs_expression),
    ),

    // basic_expr, inclusive_or_expr
    _basic_expression: $ => choice(
      $._xor_expression,
      alias($._or_binop, $.binary_expression),
    ),

    // concat_expr (concat_expr DOT basic_expr)
    _concat_lhs: $ => seq(
      $._basic_expression,
      repeat1(seq('.', $._basic_expression)),
    ),

    // concat_expr
    _concat_expression: $ => choice(
      alias($._concat_lhs, $.concat_expression),
      $._basic_expression,
    ),

    // map_expr (concat_expr MAP rhs_expr)
    _map_lhs: $ => seq(
      field('key', $._concat_expression),
      'map',
      field('map', $._rhs_expression),
    ),

    // expr (concat_expr | set_expr | map_expr)
    _expression: $ => choice(
      $._concat_expression,
      $.set_literal,
      alias($._map_lhs, $.map_expression),
    ),

    // ---- RHS ladder (rhs_expr) ----

    // primary_rhs_expr (symbol_expr | integer_expr | boolean_expr |
    // keyword_expr | protocol constants | '(' basic_rhs_expr ')')
    _primary_rhs_expression: $ => choice(
      $._symbol_expression,
      $.boolean_expression,
      $._keyword_expression,
      $._inet_protocol_constant,
      parenthesized($._basic_rhs_expression),
    ),

    // shift_rhs_expr (shift_rhs_expr LSHIFT/RSHIFT primary_rhs_expr)
    _shift_rhs_binop: $ => seq(
      field('left', $._shift_rhs_expression),
      field('operator', choice('<<', 'lshift', '>>', 'rshift')),
      field('right', $._primary_rhs_expression),
    ),

    // shift_rhs_expr
    _shift_rhs_expression: $ => choice(
      $._primary_rhs_expression,
      alias($._shift_rhs_binop, $.binary_expression),
    ),

    // and_rhs_expr (and_rhs_expr AMPERSAND shift_rhs_expr)
    _and_rhs_binop: $ => seq(
      field('left', $._and_rhs_expression),
      field('operator', choice('&', 'and')),
      field('right', $._shift_rhs_expression),
    ),

    // and_rhs_expr
    _and_rhs_expression: $ => choice(
      $._shift_rhs_expression,
      alias($._and_rhs_binop, $.binary_expression),
    ),

    // exclusive_or_rhs_expr (exclusive_or_rhs_expr CARET and_rhs_expr)
    _xor_rhs_binop: $ => seq(
      field('left', $._xor_rhs_expression),
      field('operator', choice('^', 'xor')),
      field('right', $._and_rhs_expression),
    ),

    // exclusive_or_rhs_expr
    _xor_rhs_expression: $ => choice(
      $._and_rhs_expression,
      alias($._xor_rhs_binop, $.binary_expression),
    ),

    // inclusive_or_rhs_expr (inclusive_or_rhs_expr '|' exclusive_or_rhs_expr)
    _or_rhs_binop: $ => seq(
      field('left', $._basic_rhs_expression),
      field('operator', choice('|', 'or')),
      field('right', $._xor_rhs_expression),
    ),

    // basic_rhs_expr, inclusive_or_rhs_expr
    _basic_rhs_expression: $ => choice(
      $._xor_rhs_expression,
      alias($._or_rhs_binop, $.binary_expression),
    ),

    // prefix_rhs_expr (basic_rhs_expr SLASH NUM)
    _prefix_rhs: $ => seq(
      field('value', $._basic_rhs_expression),
      '/',
      field('length', $.number),
    ),

    // range_rhs_expr (basic_rhs_expr DASH basic_rhs_expr)
    _range_rhs: $ => seq(
      field('from', $._basic_rhs_expression),
      '-',
      field('to', $._basic_rhs_expression),
    ),

    // multiton_rhs_expr (prefix_rhs_expr | range_rhs_expr)
    _multiton_rhs_expression: $ => choice(
      alias($._prefix_rhs, $.prefix_expression),
      alias($._range_rhs, $.range_expression),
    ),

    // concat_rhs_expr (basic_rhs_expr | multiton_rhs_expr
    //                 | concat_rhs_expr DOT (multiton_rhs_expr | basic_rhs_expr))
    _concat_rhs_operand: $ => choice(
      $._basic_rhs_expression,
      $._multiton_rhs_expression,
    ),

    // concat_rhs_expr (DOT recursion)
    _concat_rhs: $ => seq(
      $._concat_rhs_operand,
      repeat1(seq('.', $._concat_rhs_operand)),
    ),

    // concat_rhs_expr
    _concat_rhs_expression: $ => choice(
      alias($._concat_rhs, $.concat_expression),
      $._concat_rhs_operand,
    ),

    // rhs_expr (concat_rhs_expr | set_expr | set_ref_symbol_expr)
    _rhs_expression: $ => choice(
      $._concat_rhs_expression,
      $.set_literal,
      $.set_reference,
    ),

    // list_rhs_expr
    comma_list: $ => seq(
      $._basic_rhs_expression,
      repeat1(seq(',', $._basic_rhs_expression)),
    ),

    // boolean_expr, boolean_keys
    boolean_expression: $ => choice('exists', 'missing'),

    // keyword_expr; these bareword tokens are also used elsewhere in the
    // grammar as prefixes of longer productions (e.g. 'ether'/'ip'/'ip6'/
    // 'vlan'/'arp' start payload_expression's header-field accesses), so an
    // explicit alternative is needed wherever such a longer production is
    // reachable from the same position, or the parser commits to the
    // longer production and fails when the expected continuation is absent
    _keyword_expression: $ => choice(
      alias('ether', $.identifier),
      alias('ip', $.identifier),
      alias('ip6', $.identifier),
      alias('vlan', $.identifier),
      alias('arp', $.identifier),
      alias('dnat', $.identifier),
      alias('snat', $.identifier),
      alias('ecn', $.identifier),
      alias('reset', $.identifier),
      alias('destroy', $.identifier),
      alias('original', $.identifier),
      alias('reply', $.identifier),
      alias('label', $.identifier),
      alias('last', $.identifier),
    ),

    // inet_protocol_type constants (TCP/UDP/UDPLITE/ESP/AH/ICMP/IGMP/ICMP6/
    // GRE/COMP/DCCP/SCTP), and the REDIRECT icmp_type_type constant; both
    // are folded into primary_rhs_expr in bison
    _inet_protocol_constant: $ => alias(
      choice(
        'tcp', 'udp', 'udplite', 'esp', 'ah', 'icmp', 'igmp', 'icmp6',
        'gre', 'comp', 'dccp', 'sctp', 'redirect',
      ),
      $.identifier,
    ),

    // ---- stmt ladder (stmt_expr) ----

    // primary_stmt_expr (symbol_expr | integer_expr | boolean_expr |
    // keyword_expr | meta_expr | rt_expr | tunnel_expr | ct_expr |
    // numgen_expr | hash_expr | payload_expr | socket_expr | fib_expr |
    // osf_expr | '(' basic_stmt_expr ')'); note: no exthdr_expr, no xfrm_expr
    _primary_statement_expression: $ => choice(
      $._symbol_expression,
      $.boolean_expression,
      $._keyword_expression,
      $.meta_expression,
      $.rt_expression,
      $.tunnel_expression,
      $.ct_expression,
      $.numgen_expression,
      $.hash_expression,
      $.payload_expression,
      $.socket_expression,
      $.fib_expression,
      $.osf_expression,
      parenthesized($._basic_stmt_expression),
    ),

    // shift_stmt_expr (shift_stmt_expr LSHIFT/RSHIFT primary_stmt_expr)
    _shift_stmt_binop: $ => seq(
      field('left', $._shift_stmt_expression),
      field('operator', choice('<<', 'lshift', '>>', 'rshift')),
      field('right', $._primary_statement_expression),
    ),

    // shift_stmt_expr
    _shift_stmt_expression: $ => choice(
      $._primary_statement_expression,
      alias($._shift_stmt_binop, $.binary_expression),
    ),

    // and_stmt_expr (and_stmt_expr AMPERSAND shift_stmt_expr)
    _and_stmt_binop: $ => seq(
      field('left', $._and_stmt_expression),
      field('operator', choice('&', 'and')),
      field('right', $._shift_stmt_expression),
    ),

    // and_stmt_expr
    _and_stmt_expression: $ => choice(
      $._shift_stmt_expression,
      alias($._and_stmt_binop, $.binary_expression),
    ),

    // exclusive_or_stmt_expr (exclusive_or_stmt_expr CARET and_stmt_expr)
    _xor_stmt_binop: $ => seq(
      field('left', $._xor_stmt_expression),
      field('operator', choice('^', 'xor')),
      field('right', $._and_stmt_expression),
    ),

    // exclusive_or_stmt_expr
    _xor_stmt_expression: $ => choice(
      $._and_stmt_expression,
      alias($._xor_stmt_binop, $.binary_expression),
    ),

    // inclusive_or_stmt_expr (inclusive_or_stmt_expr '|'
    // exclusive_or_stmt_expr)
    _or_stmt_binop: $ => seq(
      field('left', $._basic_stmt_expression),
      field('operator', choice('|', 'or')),
      field('right', $._xor_stmt_expression),
    ),

    // basic_stmt_expr, inclusive_or_stmt_expr
    _basic_stmt_expression: $ => choice(
      $._xor_stmt_expression,
      alias($._or_stmt_binop, $.binary_expression),
    ),

    // concat_stmt_expr (concat_stmt_expr DOT primary_stmt_expr)
    _concat_stmt: $ => seq(
      $._basic_stmt_expression,
      repeat1(seq('.', $._primary_statement_expression)),
    ),

    // concat_stmt_expr
    _concat_stmt_expression: $ => choice(
      alias($._concat_stmt, $.concat_expression),
      $._basic_stmt_expression,
    ),

    // map_stmt_expr (concat_stmt_expr MAP map_stmt_expr_set),
    // map_stmt_expr_set (set_expr | set_ref_expr)
    _map_stmt: $ => seq(
      field('key', $._concat_stmt_expression),
      'map',
      field('value', choice($.set_literal, $.set_reference, $.variable_reference)),
    ),

    // prefix_stmt_expr (basic_stmt_expr SLASH NUM)
    _prefix_stmt: $ => seq(
      field('value', $._basic_stmt_expression),
      '/',
      field('length', $.number),
    ),

    // range_stmt_expr (basic_stmt_expr DASH basic_stmt_expr)
    _range_stmt: $ => seq(
      field('from', $._basic_stmt_expression),
      '-',
      field('to', $._basic_stmt_expression),
    ),

    // symbol_stmt_expr (symbol_expr | keyword_expr)
    _stmt_symbol: $ => choice(
      $.identifier, $.quoted_string, $.variable_reference, $._keyword_expression,
    ),

    // list_stmt_expr
    _stmt_comma_list: $ => seq(
      $._stmt_symbol,
      repeat1(seq(',', $._stmt_symbol)),
    ),

    // stmt_expr (map_stmt_expr | multiton_stmt_expr | list_stmt_expr),
    // multiton_stmt_expr (prefix_stmt_expr | range_stmt_expr)
    _stmt_expression: $ => choice(
      alias($._map_stmt, $.map_expression),
      $._concat_stmt_expression,
      alias($._prefix_stmt, $.prefix_expression),
      alias($._range_stmt, $.range_expression),
      alias($._stmt_comma_list, $.comma_list),
    ),

    // ---- selector expressions (selector_expr) ----

    // selector_expr
    _selector_expression: $ => choice(
      $.payload_expression,
      $.exthdr_expression,
      $.rt_expression,
      $.meta_expression,
      $.ct_expression,
      $.numgen_expression,
      $.hash_expression,
      $.fib_expression,
      $.osf_expression,
      $.ipsec_expression,
      $.socket_expression,
      $.tunnel_expression,
    ),

    // tunnel_expr, tunnel_key
    tunnel_expression: $ => seq('tunnel', field('key', choice('path', 'id'))),

    // numgen_expr, numgen_type, offset_opt
    numgen_expression: $ => seq(
      'numgen', field('mode', choice('inc', 'random')), 'mod', field('mod', $.number),
      optional(seq('offset', field('offset', $.number))),
    ),

    // hash_expr, offset_opt
    hash_expression: $ => choice(
      seq(
        'jhash', field('expr', $._expression), 'mod', field('mod', $.number),
        optional(seq('seed', field('seed', $.number))),
        optional(seq('offset', field('offset', $.number))),
      ),
      seq(
        'symhash', 'mod', field('mod', $.number),
        optional(seq('offset', field('offset', $.number))),
      ),
    ),

    // fib_expr, fib_result
    fib_expression: $ => seq(
      'fib', field('flags', $._fib_flag_list),
      field('result', choice('oif', 'oifname', 'type', 'check')),
    ),

    // fib_tuple
    _fib_flag_list: $ => seq($._fib_flag, repeat(seq('.', $._fib_flag))),

    // fib_flag
    _fib_flag: $ => choice('saddr', 'daddr', 'mark', 'iif', 'oif'),

    // osf_expr, osf_ttl
    osf_expression: $ => seq(
      'osf',
      optional(seq('ttl', field('ttl', choice('loose', 'skip')))),
      field('field', choice('version', 'name')),
    ),

    // xfrm_expr, xfrm_dir, xfrm_spnum, xfrm_state_key, xfrm_state_proto_key
    ipsec_expression: $ => choice(
      seq(
        'ipsec', field('direction', choice('in', 'out')),
        optional(seq('spnum', field('spnum', $.number))),
        field('field', choice('spi', 'reqid')),
      ),
      seq(
        'ipsec', field('direction', choice('in', 'out')),
        optional(seq('spnum', field('spnum', $.number))),
        field('family', choice('ip', 'ip6')),
        field('field', choice('daddr', 'saddr')),
      ),
    ),

    // socket_expr, socket_key
    socket_expression: $ => choice(
      seq('socket', field('key', choice('transparent', 'wildcard', 'mark'))),
      seq('socket', 'cgroupv2', 'level', field('level', $.number)),
    ),

    // inner_eth_expr: eth_hdr_expr | vlan_hdr_expr | arp_hdr_expr
    _inner_eth_expression: $ => choice(
      seq('ether', field('field', choice('saddr', 'daddr', 'type'))),
      seq('vlan', field('field', choice('id', 'cfi', 'dei', 'pcp', 'type'))),
      seq('arp', field('field', choice('htype', 'ptype', 'hlen', 'plen', 'operation'))),
      seq('arp', field('field', choice('saddr', 'daddr')), field('kind', choice('ether', 'ip'))),
    ),

    // inner_inet_expr: ip_hdr_expr | icmp_hdr_expr | igmp_hdr_expr |
    // ip6_hdr_expr | icmp6_hdr_expr | auth_hdr_expr | esp_hdr_expr |
    // comp_hdr_expr | udp_hdr_expr | udplite_hdr_expr | tcp_hdr_expr |
    // dccp_hdr_expr | sctp_hdr_expr | th_hdr_expr (with their *_hdr_field
    // rules and tcp_hdr_option_type / tcp_hdr_option_kind_and_field /
    // tcpopt_field_*)
    _inner_inet_expression: $ => choice(
      seq('ip', field('field', choice(
        'version', 'hdrlength', 'dscp', 'ecn', 'length', 'id', 'frag-off',
        'ttl', 'protocol', 'checksum', 'saddr', 'daddr',
      ))),
      // ip_hdr_expr: IP OPTION ip_option_type ip_option_field |
      // IP OPTION ip_option_type (presence form, implies field=type)
      seq(
        'ip', 'option', field('kind', choice('lsrr', 'rr', 'ssrr', 'ra')),
        optional(field('field', choice('type', 'length', 'value', 'ptr', 'addr'))),
      ),
      seq('ip6', field('field', choice(
        'version', 'dscp', 'ecn', 'flowlabel', 'length', 'nexthdr',
        'hoplimit', 'saddr', 'daddr',
      ))),
      seq('icmp', field('field', choice('type', 'code', 'checksum', 'id', 'seq', 'gateway', 'mtu'))),
      seq('icmpv6', field('field', choice(
        'type', 'code', 'checksum', 'param-problem', 'mtu', 'id', 'seq',
        'max-delay', 'taddr', 'daddr',
      ))),
      seq('igmp', field('field', choice('type', 'checksum', 'mrt', 'group'))),
      seq('ah', field('field', choice('nexthdr', 'hdrlength', 'reserved', 'spi', 'seq'))),
      seq('esp', field('field', choice('spi', 'seq'))),
      seq('comp', field('field', choice('nexthdr', 'flags', 'cpi'))),
      seq('udp', field('field', choice('sport', 'dport', 'length', 'checksum'))),
      seq('udplite', field('field', choice('sport', 'dport', 'csumcov', 'checksum'))),
      seq('tcp', field('field', choice(
        'sport', 'dport', 'seq', 'ackseq', 'doff', 'reserved', 'flags',
        'window', 'checksum', 'urgptr',
      ))),
      seq(
        'tcp', 'option', field('kind', choice('mss', 'maxseg')),
        field('field', choice('size', 'length')),
      ),
      seq(
        'tcp', 'option',
        field('kind', choice('sack', 'sack0', 'sack1', 'sack2', 'sack3', 'sack-permitted', 'sack-perm')),
        field('field', choice('left', 'right', 'length')),
      ),
      seq('tcp', 'option', field('kind', 'window'), field('field', choice('count', 'length'))),
      seq(
        'tcp', 'option', field('kind', 'timestamp'),
        field('field', choice('tsval', 'tsecr', 'length')),
      ),
      seq('tcp', 'option', field('kind', 'mptcp'), field('field', choice('subtype', 'length'))),
      seq(
        'tcp', 'option',
        field('kind', choice('echo', 'eol', 'fastopen', 'md5sig', 'nop', 'noop', $.number)),
        field('field', 'length'),
      ),
      seq(
        'tcp', 'option', '@',
        field('kind', $.number), ',', field('offset', $.number), ',', field('length', $.number),
      ),
      seq('dccp', field('field', choice('sport', 'dport', 'type'))),
      seq('dccp', 'option', field('option', $.number)),
      seq('sctp', field('field', choice('sport', 'dport', 'vtag', 'checksum'))),
      seq('sctp', 'chunk', $._sctp_chunk_expression),
      seq('th', field('field', choice('sport', 'dport'))),
    ),

    // inner_expr: inner_eth_expr | inner_inet_expr
    _inner_expression: $ => choice($._inner_eth_expression, $._inner_inet_expression),

    // payload_expr; the alternatives correspond to eth_hdr_expr,
    // vlan_hdr_expr, arp_hdr_expr, ip_hdr_expr, icmp_hdr_expr, igmp_hdr_expr,
    // ip6_hdr_expr, icmp6_hdr_expr, auth_hdr_expr, esp_hdr_expr,
    // comp_hdr_expr, udp_hdr_expr, udplite_hdr_expr, tcp_hdr_expr,
    // dccp_hdr_expr, sctp_hdr_expr, th_hdr_expr, vxlan_hdr_expr,
    // geneve_hdr_expr, gre_hdr_expr, gretap_hdr_expr (with their
    // *_hdr_field rules and tcp_hdr_option_type /
    // tcp_hdr_option_kind_and_field / tcpopt_field_*)
    payload_expression: $ => choice(
      $.payload_raw_expression,
      $._inner_eth_expression,
      $._inner_inet_expression,
      // vxlan_hdr_expr: VXLAN vxlan_hdr_field | VXLAN inner_expr
      seq('vxlan', choice(
        field('field', choice('vni', 'flags')),
        field('inner', $._inner_expression),
      )),
      // geneve_hdr_expr: GENEVE geneve_hdr_field | GENEVE inner_expr
      seq('geneve', choice(
        field('field', choice('vni', 'type')),
        field('inner', $._inner_expression),
      )),
      // gre_hdr_expr: GRE gre_hdr_field | GRE inner_inet_expr
      seq('gre', choice(
        field('field', choice('version', 'flags', 'protocol')),
        field('inner', $._inner_inet_expression),
      )),
      // gretap_hdr_expr: GRETAP inner_expr
      seq('gretap', field('inner', $._inner_expression)),
    ),

    // payload_raw_expr; payload_base_spec
    payload_raw_expression: $ => seq(
      '@',
      field('base', choice('ll', 'nh', 'th', 'ih')),
      ',', field('offset', $.number),
      ',', field('length', $.number),
    ),

    // sctp_chunk_type
    _sctp_chunk_type: $ => choice(
      'data', 'init', 'init-ack', 'sack', 'heartbeat', 'heartbeat-ack', 'abort',
      'shutdown', 'shutdown-ack', 'error', 'cookie-echo', 'cookie-ack',
      'ecne', 'cwr', 'shutdown-complete', 'asconf-ack', 'forward-tsn', 'asconf',
    ),

    // sctp_chunk_alloc; the type-specific alternatives restrict field choice
    // to what that chunk type actually supports, layered over the generic
    // "any type, presence-only or common field" alternative that bison's
    // "sctp_chunk_type sctp_chunk_common_field" production allows for every type
    _sctp_chunk_expression: $ => choice(
      seq(field('type', $._sctp_chunk_type), optional(field('field', $._sctp_chunk_common_field))),
      seq(field('type', 'data'), field('field', $._sctp_chunk_data_field)),
      seq(field('type', choice('init', 'init-ack')), field('field', $._sctp_chunk_init_field)),
      seq(field('type', 'sack'), field('field', $._sctp_chunk_sack_field)),
      seq(field('type', 'shutdown'), field('field', 'cum-tsn-ack')),
      seq(field('type', choice('ecne', 'cwr')), field('field', 'lowest-tsn')),
      seq(field('type', choice('asconf-ack', 'asconf')), field('field', 'seqno')),
      seq(field('type', 'forward-tsn'), field('field', 'new-cum-tsn')),
    ),

    // sctp_chunk_common_field
    _sctp_chunk_common_field: $ => choice('type', 'flags', 'length'),

    // sctp_chunk_data_field
    _sctp_chunk_data_field: $ => choice('tsn', 'stream', 'ssn', 'ppid'),

    // sctp_chunk_init_field
    _sctp_chunk_init_field: $ => choice(
      'init-tag', 'a-rwnd', 'num-outbound-streams', 'num-inbound-streams', 'initial-tsn',
    ),

    // sctp_chunk_sack_field
    _sctp_chunk_sack_field: $ => choice(
      'cum-tsn-ack', 'a-rwnd', 'num-gap-ack-blocks', 'num-dup-tsns',
    ),

    // exthdr_expr (hbh_hdr_expr, rt_hdr_expr, rt0_hdr_expr, rt2_hdr_expr,
    // rt4_hdr_expr [srh], frag_hdr_expr, dst_hdr_expr, mh_hdr_expr, with
    // their *_hdr_field rules), exthdr_exists_expr, exthdr_key
    exthdr_expression: $ => choice(
      seq('hbh', field('field', choice('nexthdr', 'hdrlength'))),
      seq('rt', field('field', choice('nexthdr', 'hdrlength', 'type', 'seg-left'))),
      seq('rt0', 'addr', '[', field('index', $.number), ']'),
      seq('rt2', field('field', 'addr')),
      seq('srh', field('field', choice('last-entry', 'flags', 'tag'))),
      seq('srh', 'sid', '[', field('index', $.number), ']'),
      seq('frag', field('field', choice(
        'nexthdr', 'reserved', 'frag-off', 'reserved2', 'more-fragments', 'id',
      ))),
      seq('dst', field('field', choice('nexthdr', 'hdrlength'))),
      seq('mh', field('field', choice('nexthdr', 'hdrlength', 'type', 'reserved', 'checksum'))),
      seq('exthdr', field('presence', choice('hbh', 'rt', 'frag', 'dst', 'mh'))),
    ),

    // rt_expr, rt_key, nf_key_proto
    rt_expression: $ => seq(
      'rt',
      optional(field('family', choice('ip', 'ip6'))),
      field('field', choice('classid', 'nexthop', 'mtu', 'ipsec')),
    ),

    // meta_expr (META meta_key | meta_key_unqualified | META STRING)
    meta_expression: $ => choice(
      seq('meta', field('key', choice($._meta_key, $.identifier))),
      field('key', $._meta_key_unqualified),
    ),

    // meta_key
    _meta_key: $ => choice($._meta_key_unqualified, $._meta_key_qualified),

    // meta_key_qualified; keys beyond bison's five (LENGTH, PROTOCOL,
    // PRIORITY, RANDOM, SECMARK) are reached there via META STRING and
    // meta_key_parse()
    _meta_key_qualified: $ => choice(
      'length', 'protocol', 'priority', 'random', 'secmark',
      'nfproto', 'l4proto', 'iifkind', 'oifkind', 'ibrpvid', 'ibrvproto',
      'sdif', 'sdifname', 'broute', 'ibrhwaddr',
    ),

    // meta_key_unqualified
    _meta_key_unqualified: $ => choice(
      'mark', 'iif', 'iifname', 'iiftype', 'oif', 'oifname', 'oiftype',
      'skuid', 'skgid', 'nftrace', 'rtclassid', 'ibriport', 'obriport',
      'ibrname', 'obrname', 'pkttype', 'cpu', 'iifgroup', 'oifgroup',
      'cgroup', 'ipsec', 'time', 'day', 'hour',
    ),

    // ct_expr, ct_dir, ct_key_proto_field
    ct_expression: $ => choice(
      seq('ct', field('key', $._ct_key)),
      seq('ct', field('direction', choice('original', 'reply')), field('key', $._ct_dir_key)),
      seq(
        'ct',
        field('direction', choice('original', 'reply')),
        field('family', choice('ip', 'ip6')),
        field('key', choice('saddr', 'daddr')),
      ),
    ),

    // ct_key, ct_key_dir_optional
    _ct_key: $ => choice(
      'l3proto', 'protocol', 'mark', 'state', 'direction', 'status',
      'expiration', 'helper', 'saddr', 'daddr', 'proto-src', 'proto-dst',
      'label', 'event', 'secmark', 'id', 'bytes', 'packets', 'avgpkt', 'zone',
    ),

    // ct_key_dir, ct_key_dir_optional
    _ct_dir_key: $ => choice(
      'saddr', 'daddr', 'l3proto', 'protocol', 'proto-src', 'proto-dst',
      'bytes', 'packets', 'avgpkt', 'zone',
    ),

    // symbol_expr, integer_expr; addresses, MAC addresses, and time strings
    // are plain STRINGs to the bison lexer and are only interpreted during
    // evaluation
    _symbol_expression: $ => choice(
      $.number,
      $.identifier,
      $.quoted_string,
      $.ipv4_address,
      $.ipv6_address,
      $.ipv6_address_bracketed,
      $.mac_address,
      $.timespan,
      $.variable_reference,
    ),

    // set_elem_key_expr (ASTERISK)
    catchall: $ => '*',

    // set_elem_key_expr (set_lhs_expr [= concat_rhs_expr] | ASTERISK)
    _set_elem_key: $ => choice(
      $._concat_rhs_expression,
      $.catchall,
    ),

    // set_elem_expr, set_elem_expr_alloc, set_elem_expr_options,
    // set_elem_stmt_list (key [stmt_list] [expr_options [stmt_list]])
    set_elem: $ => seq(
      field('key', $._set_elem_key),
      choice(
        seq(
          repeat1($._stateful_statement),
          optional(seq(repeat1($._set_elem_option), repeat($._stateful_statement))),
        ),
        seq(repeat1($._set_elem_option), repeat($._stateful_statement)),
      ),
    ),

    // set_rhs_expr (concat_rhs_expr | verdict_expr)
    _set_rhs_expression: $ => choice(
      $._concat_rhs_expression,
      $.verdict_expression,
    ),

    // set_list_member_expr (set_elem_expr COLON set_rhs_expr)
    map_pair: $ => seq(
      field('key', choice($.set_elem, $._set_elem_key)),
      ':',
      field('value', $._set_rhs_expression),
    ),

    // set_list_member_expr
    _set_member: $ => choice($.map_pair, $.set_elem, $._set_elem_key),

    // set_expr, set_list_expr
    set_literal: $ => braced(
      optional($._newline),
      $._set_member,
      optional($._newline),
      repeat(seq(',', optional($._newline), $._set_member, optional($._newline))),
      optional(seq(',', optional($._newline))),
    ),

    // scanner.l "#"...
    comment: $ => token(/#[^\n]*/),

    // scanner.l NEWLINE
    _newline: $ => token(/\r?\n/),

    // stmt_separator
    _statement_separator: $ => choice($._newline, ';'),

    // identifier, string; scanner.l STRING
    identifier: $ => IDENTIFIER_REGEX,

    // scanner.l NUM (decstring | hexstring)
    number: $ => /0[xX][0-9a-fA-F]+|[0-9]+/,

    // string; scanner.l QUOTED_STRING
    quoted_string: $ => /"[^"]*"/,

    // string; scanner.l ASTERISK_STRING
    wildcard: $ => WILDCARD_REGEX,

    // scanner.l STRING; parsed as an address during evaluation, not in the
    // bison grammar
    ipv4_address: $ => token(prec(1, IPV4_ADDRESS_LITERAL)),

    // scanner.l STRING; parsed as an address during evaluation
    ipv6_address: $ => token(prec(1, IPV6_ADDRESS_LITERAL)),

    // scanner.l '[' STRING ']' (bracketed IPv6 in nat expressions)
    ipv6_address_bracketed: $ => seq(
      '[',
      field('address', alias(token.immediate(prec(1, IPV6_ADDRESS_LITERAL)), $.ipv6_address)),
      token.immediate(']'),
    ),

    // scanner.l STRING; parsed as a MAC address during evaluation
    mac_address: $ => token(prec(1, MAC_ADDRESS_LITERAL)),

    // scanner.l STRING; parsed via time_spec/set_elem_time_spec during
    // evaluation
    timespan: $ => token(TIME_LITERAL),

    // variable_expr ('$' identifier)
    variable_reference: $ => seq('$', alias(token.immediate(IDENTIFIER_REGEX), $.identifier)),

    // set_ref_symbol_expr (AT identifier)
    set_reference: $ => seq('@', alias(token.immediate(IDENTIFIER_REGEX), $.identifier)),
  },
});
