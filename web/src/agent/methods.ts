// get_methods: passages from the project write-up (docs/methods.md and docs/results.md), found by a plain word match.
// The two files load only on the first question about methods (one small lazy chunk).

interface Section {
  doc: 'methods' | 'results';
  title: string;
  text: string;
}

let sections: Promise<Section[]> | null = null;

/** Split a markdown file at its ## and ### headings. */
export function splitSections(doc: Section['doc'], md: string): Section[] {
  const out: Section[] = [];
  let title = 'Introduction';
  let buf: string[] = [];
  const flush = () => {
    const text = buf.join('\n').trim();
    if (text) out.push({ doc, title, text });
    buf = [];
  };
  for (const line of md.split('\n')) {
    const h = /^#{2,3}\s+(.+)$/.exec(line);
    if (h) {
      flush();
      title = h[1].trim();
    } else buf.push(line);
  }
  flush();
  return out;
}

function load() {
  sections ??= Promise.all([import('../../../docs/methods.md?raw'), import('../../../docs/results.md?raw')])
    .then(([m, r]) => [...splitSections('methods', m.default), ...splitSections('results', r.default)])
    .catch((e) => {
      sections = null;
      throw e;
    });
  return sections;
}

const STOP = new Set(['the', 'and', 'for', 'how', 'what', 'does', 'did', 'was', 'are', 'this', 'that', 'with', 'from', 'why', 'which', 'when', 'where', 'who', 'you', 'your', 'into', 'about', 'there', 'they', 'their', 'have', 'has', 'not', 'can', 'its', 'use', 'used']);
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => w.replace(/(ing|ed|es|s)$/, ''));

/** The best matching sections, each cut to its best paragraphs. */
export function rank(all: Section[], query: string, top = 3) {
  const q = [...new Set(words(query))];
  if (!q.length) return [];
  const score = (s: string) => {
    const w = words(s);
    return q.reduce((n, t) => n + w.filter((x) => x === t || x.startsWith(t)).length, 0);
  };
  return all
    .map((s) => ({ s, n: score(s.text) + 4 * score(s.title) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, top)
    .map(({ s }) => {
      // Keep the paragraphs that match best, in their order, up to about 1,800 characters.
      const paras = s.text.split(/\n\s*\n/).map((p, i) => ({ p: p.trim(), i, n: score(p) }));
      const keep = [...paras].sort((a, b) => b.n - a.n);
      let room = 1800;
      const chosen: typeof paras = [];
      for (const p of keep) {
        if (room <= 0) break;
        if (p.n === 0 && chosen.length) continue;
        chosen.push(p);
        room -= p.p.length;
      }
      return { document: `docs/${s.doc}.md`, section: s.title, text: chosen.sort((a, b) => a.i - b.i).map((p) => p.p).join('\n\n').slice(0, 2200) };
    });
}

export async function searchMethods(query: string) {
  const hits = rank(await load(), query);
  return hits.length ? { passages: hits } : { passages: [], say: 'The project write-up does not cover that.' };
}
