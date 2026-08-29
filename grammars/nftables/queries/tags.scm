;;; Chain definitions

; chain <name> { ... } inside a table block
(chain_declaration
  name: (identifier) @name) @definition.function

; [add] chain <table> <name> [{ ... }]
(add_command
  kind: "chain"
  name: (identifier) @name) @definition.function

; create chain <table> <name> [{ ... }]
(create_command
  kind: "chain"
  name: (identifier) @name) @definition.function

;;; Chain references

; jump <name> / goto <name>
(verdict_expression
  target: (identifier) @name) @reference.call
