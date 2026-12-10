// Custom Shiki grammars for the compiler notes: Bison/Yacc (```bison) and Lex/Flex (```lex).
// Shiki bundles neither. Both embed C for actions, prologue and epilogue, so C is exported
// here too and must be registered alongside them (see `shikiConfig.langs` in astro.config.ts).
//
// The grammars cope with fragments as well as whole files: before the first `%%` the
// top level accepts declarations *and* rules, because most snippets in the notes are
// a handful of rules with no section markers at all.
import { bundledLanguages, type LanguageRegistration } from 'shiki'

// Write patterns as regex literals so they are syntax-checked and need no double escaping.
const re = (r: RegExp) => r.source
const NEVER = re(/(?!)/) // end pattern for sections that run to the end of the block

export const cLang: LanguageRegistration[] = (await bundledLanguages.c()).default

const comments = {
  patterns: [
    { name: 'comment.block.c', begin: re(/\/\*/), end: re(/\*\//) },
    { name: 'comment.line.double-slash.c', match: re(/\/\/.*$/) }
  ]
}

const directive = (lang: string) => ({ name: `keyword.control.directive.${lang}` })

// `%{ … %}`: verbatim C copied into the generated file
const cBlock = (lang: string) => ({
  name: 'meta.embedded.block.c',
  begin: re(/^%\{/),
  end: re(/^%\}/),
  beginCaptures: { 0: directive(lang) },
  endCaptures: { 0: directive(lang) },
  patterns: [{ include: 'source.c' }]
})

// `{ … }` action: C, with nested braces kept balanced
const action = (lang: string) => ({
  name: `meta.block.action.${lang}`,
  begin: re(/\{/),
  end: re(/\}/),
  beginCaptures: { 0: { name: `punctuation.section.block.begin.${lang}` } },
  endCaptures: { 0: { name: `punctuation.section.block.end.${lang}` } },
  patterns: [{ include: '#action-braces' }, { include: 'source.c' }]
})

const actionBraces = {
  begin: re(/\{/),
  end: re(/\}/),
  patterns: [{ include: '#action-braces' }, { include: 'source.c' }]
}

// Second `%%`: everything after it is plain C
const epilogue = (lang: string) => ({
  name: 'meta.embedded.block.c',
  begin: re(/^%%/),
  end: NEVER,
  beginCaptures: { 0: directive(lang) },
  patterns: [{ include: 'source.c' }]
})

export const bisonLang: LanguageRegistration = {
  name: 'bison',
  displayName: 'Bison',
  scopeName: 'source.bison',
  aliases: ['yacc'],
  embeddedLangs: ['c'],
  patterns: [
    { include: '#comments' },
    { include: '#c-block' },
    { include: '#rules-section' },
    { include: '#grammar' }
  ],
  repository: {
    comments,
    'c-block': cBlock('bison'),
    'rules-section': {
      begin: re(/^%%/),
      end: NEVER,
      beginCaptures: { 0: directive('bison') },
      patterns: [
        { include: '#comments' },
        { include: '#c-block' },
        { include: '#epilogue' },
        { include: '#grammar' }
      ]
    },
    epilogue: epilogue('bison'),
    grammar: {
      patterns: [
        { include: '#action' },
        {
          // `expr :` — the nonterminal a rule defines
          match: re(/^\s*([A-Za-z_][\w.]*)\s*(:)/),
          captures: {
            1: { name: 'entity.name.function.nonterminal.bison' },
            2: { name: 'keyword.operator.colon.bison' }
          }
        },
        { name: 'keyword.control.directive.bison', match: re(/%[A-Za-z][\w-]*/) },
        { name: 'entity.name.type.tag.bison', match: re(/<[A-Za-z_*][\w.*]*>/) },
        { name: 'keyword.operator.colon.bison', match: re(/:/) },
        { name: 'keyword.operator.alternation.bison', match: re(/\|/) },
        { name: 'keyword.operator.terminator.bison', match: re(/;/) },
        { name: 'string.quoted.single.bison', match: re(/'(?:[^'\\]|\\.)*'/) },
        { name: 'string.quoted.double.bison', match: re(/"(?:[^"\\]|\\.)*"/) },
        { name: 'keyword.other.error.bison', match: re(/\berror\b/) },
        // Tokens are spelled in capitals by convention: NUM, ID, IF
        { name: 'constant.other.token.bison', match: re(/\b[A-Z][A-Z0-9_]*\b/) }
      ]
    },
    action: action('bison'),
    'action-braces': actionBraces
  },
  // Injected so they still match inside C's own nested regions, e.g. `f($1, $3)`
  injections: {
    'L:meta.block.action.bison - comment - string': {
      patterns: [
        {
          name: 'variable.parameter.semantic-value.bison',
          match: re(/\$(?:<[\w.*]+>)?(?:\$|-?\d+|[A-Za-z_][\w.]*)/)
        },
        { name: 'variable.parameter.location.bison', match: re(/@(?:\$|-?\d+|[A-Za-z_][\w.]*)/) },
        {
          name: 'support.function.bison',
          match: re(/\b(?:yyerror|yylex|yyerrok|yyclearin|YYACCEPT|YYABORT|YYERROR|YYRECOVERING)\b/)
        },
        { name: 'support.variable.bison', match: re(/\b(?:yylval|yylloc|yytext|yylineno)\b/) }
      ]
    }
  }
}

export const lexLang: LanguageRegistration = {
  name: 'lex',
  displayName: 'Lex',
  scopeName: 'source.lex',
  aliases: ['flex'],
  embeddedLangs: ['c'],
  patterns: [
    { include: '#comments' },
    { include: '#c-block' },
    { include: '#rules-section' },
    { include: '#option' },
    { include: '#definition' },
    { include: '#rule' },
    { include: '#action' },
    { include: 'source.c' }
  ],
  repository: {
    comments,
    'c-block': cBlock('lex'),
    'rules-section': {
      begin: re(/^%%/),
      end: NEVER,
      beginCaptures: { 0: directive('lex') },
      patterns: [
        { include: '#comments' },
        { include: '#c-block' },
        { include: '#epilogue' },
        { include: '#rule' },
        { include: '#action' },
        { include: 'source.c' }
      ]
    },
    epilogue: epilogue('lex'),
    option: { name: 'keyword.control.directive.lex', match: re(/^%[A-Za-z]+\b/) },
    // `digit   [0-9]` — a name, then a regex to the end of the line. The lookahead keeps
    // a rule with a braced action (`if   {return IF;}`) out, but lets `{letter}` in.
    definition: {
      begin: re(/^([A-Za-z_][\w-]*)\s+(?=[^\s{|]|\{[A-Za-z_][\w-]*\})/),
      end: re(/$/),
      beginCaptures: { 1: { name: 'entity.name.type.definition.lex' } },
      contentName: 'string.regexp.lex',
      patterns: [{ include: '#regex' }]
    },
    // A rule's pattern runs from column 0 to the first whitespace outside quotes and []
    rule: {
      name: 'string.regexp.lex',
      begin: re(/^(?=[^\s%])/),
      end: re(/(?=\s)|$/),
      patterns: [
        { name: 'entity.name.tag.start-condition.lex', match: re(/^<[\w,*]+>/) },
        { include: '#regex' }
      ]
    },
    regex: {
      patterns: [
        {
          name: 'string.quoted.double.lex',
          begin: re(/"/),
          end: re(/"/),
          patterns: [{ name: 'constant.character.escape.lex', match: re(/\\./) }]
        },
        {
          name: 'constant.other.character-class.set.lex',
          begin: re(/\[\^?\]?/),
          end: re(/\]/),
          patterns: [{ name: 'constant.character.escape.lex', match: re(/\\./) }]
        },
        { name: 'keyword.operator.quantifier.lex', match: re(/\{\d+(?:,\d*)?\}/) },
        {
          match: re(/(\{)([A-Za-z_][\w-]*)(\})/),
          captures: { 2: { name: 'entity.name.type.reference.lex' } }
        },
        { name: 'constant.language.eof.lex', match: re(/<<EOF>>/) },
        {
          name: 'constant.character.escape.lex',
          match: re(/\\(?:[0-7]{1,3}|x[0-9A-Fa-f]{1,2}|.)/)
        },
        { name: 'keyword.operator.quantifier.lex', match: re(/[*+?|/]/) },
        { name: 'keyword.operator.anchor.lex', match: re(/[.^$]/) }
      ]
    },
    action: action('lex'),
    'action-braces': actionBraces
  },
  injections: {
    'L:source.lex - comment - string': {
      patterns: [
        {
          name: 'support.variable.lex',
          match: re(/\b(?:yytext|yyleng|yylval|yylineno|yyin|yyout)\b/)
        },
        {
          name: 'support.function.lex',
          match: re(/\b(?:ECHO|BEGIN|REJECT|yymore|yyless|unput|yyterminate|yywrap|yylex)\b/)
        }
      ]
    }
  }
}
