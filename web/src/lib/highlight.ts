// A small Python highlighter for the Code page: splits source into lines of typed pieces (keyword, string, comment and
// so on). It covers what this project's code uses. It is not a full Python parser.

export type Kind = 'plain' | 'kw' | 'str' | 'com' | 'num' | 'def' | 'call' | 'builtin' | 'deco' | 'self' | 'op' | 'cell' | 'md';
export interface Piece {
  k: Kind;
  t: string;
}

const KEYWORDS = new Set('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case None True False'.split(' '));
const BUILTINS = new Set('print len range dict list set tuple int float str bool sum min max abs round enumerate zip map filter sorted reversed open isinstance type super any all getattr setattr hasattr iter next format repr Exception ValueError KeyError TypeError RuntimeError object staticmethod classmethod property'.split(' '));

// One alternative per kind of piece, longest first: triple-quoted strings, strings, comments, numbers, names, decorators.
const TOKEN = /([rRbBfFuU]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)))|([rRbBfFuU]{0,2}(?:"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(#[^\n]*)|(\b(?:0[xob][\da-fA-F_]+|\d[\d_]*\.?[\d_]*(?:[eE][+-]?\d+)?j?)\b|\.\d[\d_]*(?:[eE][+-]?\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(@[A-Za-z_][\w.]*)|(\n)|([^\w\s"'#@]+|[^\S\n]+)/g;

/** The source as lines of pieces. Notebook cell markers (# %%) and markdown cells get their own kinds. */
export function highlightPython(src: string): Piece[][] {
  const lines: Piece[][] = [[]];
  const push = (k: Kind, t: string) => {
    // Multi-line pieces (triple-quoted strings) are split at line ends.
    const parts = t.split('\n');
    parts.forEach((p, i) => {
      if (i > 0) lines.push([]);
      if (p) lines[lines.length - 1].push({ k, t: p });
    });
  };
  let prev = '';
  let afterDef = false;
  TOKEN.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN.exec(src))) {
    const [all, tri, str, com, num, name, deco, nl] = m;
    if (tri || str) push('str', all);
    else if (com) {
      if (/^# %%/.test(com)) push('cell', com);
      else push('com', com);
    } else if (num) push('num', all);
    else if (name) {
      let k: Kind = 'plain';
      if (afterDef) k = 'def';
      else if (KEYWORDS.has(name)) k = 'kw';
      else if (name === 'self' || name === 'cls') k = 'self';
      else if (BUILTINS.has(name) && prev !== '.') k = 'builtin';
      else if (src[TOKEN.lastIndex] === '(') k = 'call';
      afterDef = name === 'def' || name === 'class';
      push(k, name);
    } else if (deco) push('deco', deco);
    else if (nl) lines.push([]);
    else push(/^\s+$/.test(all) ? 'plain' : 'op', all);
    if (!/^\s+$/.test(all)) prev = all.slice(-1);
  }
  return markCells(lines);
}

/** Lines inside a markdown cell (after "# %% [markdown]", up to the next marker) read as prose, not comments. */
function markCells(lines: Piece[][]): Piece[][] {
  let md = false;
  for (const line of lines) {
    const first = line.find((p) => p.t.trim());
    if (first?.k === 'cell') {
      md = first.t.includes('[markdown]');
      continue;
    }
    if (md) for (const p of line) if (p.k === 'com') p.k = 'md';
  }
  return lines;
}

/** Plain text files: one plain piece per line. */
export const plainLines = (src: string): Piece[][] => src.split('\n').map((t) => (t ? [{ k: 'plain' as Kind, t }] : []));
