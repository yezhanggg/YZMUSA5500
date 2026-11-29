// In `npm run dev`, serve api/agent.ts at /api/agent the way Vercel does. The key comes from ANTHROPIC_API_KEY in the
// shell, else from a .env file in web/ or in the repository root (both ignored by git). It never reaches the page.
// With no key, Ask says it is not available, and the rest of the map works as before.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

export default function agent(web: string, repo: string): Plugin {
  return {
    name: 'musa5500-agent',
    apply: 'serve',
    configureServer(server) {
      // Read again on a question while there is no key yet, so a key added later works without a restart.
      const readEnv = () => {
        for (const env of [resolve(web, '.env'), resolve(repo, '.env')]) {
          if (!existsSync(env)) continue;
          for (const line of readFileSync(env, 'utf8').split('\n')) {
            const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
            if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
          }
        }
      };
      readEnv();
      server.config.logger.info(process.env.ANTHROPIC_API_KEY ? '  Ask: key found, /api/agent is on' : '  Ask: no ANTHROPIC_API_KEY, /api/agent answers "not available"');
      server.middlewares.use('/api/agent', async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const text = Buffer.concat(chunks).toString('utf8');
        if (!process.env.ANTHROPIC_API_KEY) readEnv();
        const mod = await server.ssrLoadModule(resolve(web, 'api/agent.ts'));
        let code = 200;
        let body: unknown = null;
        const shim = {
          status(c: number) {
            code = c;
            return shim;
          },
          json(b: unknown) {
            body = b;
          },
          setHeader: (k: string, v: string) => res.setHeader(k, v),
        };
        let parsed: unknown = null;
        try {
          parsed = text ? JSON.parse(text) : null;
        } catch {
          parsed = null;
        }
        await mod.default({ method: req.method, body: parsed, headers: req.headers, socket: req.socket }, shim);
        res.statusCode = code;
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify(body));
      });
    },
  };
}
