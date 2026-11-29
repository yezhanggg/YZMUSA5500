// The agent loop in the browser: send the conversation, run any tools the model asks for, send the results back, until
// the final answer (at most MAX_ROUNDS tool rounds, also enforced by the server). The same loop as the lot tool's.
import { MAX_ROUNDS, type AgentContext, type AgentResponse } from './schema';

export type Turn = { role: 'user' | 'assistant'; content: unknown };

export interface AskResult {
  ok: boolean;
  text: string;
  tools: string[];
  history: Turn[];
  notConfigured?: boolean;
}

/** Shown when the server has no key: for the people using the site, not for the developer. */
export const ASK_OFF = 'Ask is not available on this site right now. The map and the Details panel still have every number.';

/** Where the server function lives. On Vercel and in `npm run dev` it is this site's own /api/agent. GitHub Pages
 *  has no server, so the page there asks the Vercel mirror. VITE_AGENT_URL overrides both. */
export function agentUrl(): string {
  const set = import.meta.env.VITE_AGENT_URL as string | undefined;
  if (set) return set;
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) return 'https://musa5500.vercel.app/api/agent';
  return '/api/agent';
}

export async function ask(
  question: string,
  history: Turn[],
  context: AgentContext,
  run: (name: string, input: Record<string, unknown>) => Promise<{ ok: boolean; result: unknown }>,
  opts: { endpoint?: string; onTool?: (name: string) => void } = {},
): Promise<AskResult> {
  const endpoint = opts.endpoint ?? agentUrl();
  const messages: Turn[] = [...history, { role: 'user', content: question }];
  const tools: string[] = [];
  for (let round = 0; round <= MAX_ROUNDS; round++) {
    let res: AgentResponse;
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages, context }) });
      res = (await r.json()) as AgentResponse;
    } catch {
      return { ok: false, text: 'Ask could not be reached. Try again in a moment.', tools, history };
    }
    if (res.type === 'error') {
      if (res.error === 'not_configured') {
        console.warn('Ask: /api/agent has no ANTHROPIC_API_KEY.');
        return { ok: false, text: ASK_OFF, tools, history, notConfigured: true };
      }
      return { ok: false, text: res.message, tools, history };
    }
    messages.push({ role: 'assistant', content: res.content });
    if (res.type === 'final') return { ok: true, text: res.text, tools, history: messages };
    const results = [];
    for (const c of res.calls) {
      opts.onTool?.(c.name);
      tools.push(c.name);
      const out = await run(c.name, c.input);
      results.push({ type: 'tool_result', tool_use_id: c.id, content: JSON.stringify(out.result), ...(out.ok ? {} : { is_error: true }) });
    }
    messages.push({ role: 'user', content: results });
  }
  return { ok: false, text: 'That took too many steps. Try a simpler question.', tools, history };
}
