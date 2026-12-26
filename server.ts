import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { INITIAL_MEMBERS, MOCK_MERCHANTS, MOCK_OFFERS } from './src/data/mockData';
import { GEMINI_AGENT_MODEL, runGeminiAgent } from './server/geminiAgent';
import { validateAgentRequest } from './server/validators';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Reasonable JSON payload limit & disable x-powered-by
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

/** Health check for Cloud Run readiness/liveness probes */
app.get('/api/health', (_req: Request, res: Response) => {
  const project = process.env.GOOGLE_CLOUD_PROJECT?.trim() || '';
  const location = process.env.GOOGLE_CLOUD_LOCATION?.trim() || 'us-central1';
  const vertexConfigured = Boolean(project);
  res.json({
    status: 'ok',
    service: 'group-decision-agent',
    provider: 'vertex-ai-adc',
    model: GEMINI_AGENT_MODEL,
    location,
    vertexConfigured,
    timestamp: new Date().toISOString(),
  });
});

/** Mock database catalog endpoint (clearly labeled fictional data) */
app.get('/api/catalog', (_req: Request, res: Response) => {
  res.json({
    mockDataNotice: 'Fictional MOCK DATA only. Not real BOGO Liv promotions.',
    merchantsCount: MOCK_MERCHANTS.length,
    offersCount: MOCK_OFFERS.length,
    merchants: MOCK_MERCHANTS,
    offers: MOCK_OFFERS,
    defaultMembers: INITIAL_MEMBERS,
  });
});

/** Real Gemini tool-calling agent evaluation endpoint */
app.post('/api/agent/run', async (req: Request, res: Response) => {
  const parsed = validateAgentRequest(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const result = await runGeminiAgent({
      ...parsed.value,
      mode: 'evaluate',
    });
    res.json(result);
  } catch (err) {
    const statusCode =
      (err as { statusCode?: number }).statusCode && Number.isInteger((err as { statusCode?: number }).statusCode)
        ? (err as { statusCode: number }).statusCode
        : 502;
    const message =
      err instanceof Error ? err.message : 'Unexpected server error calling Gemini agent.';
    res.status(statusCode).json({
      error: message,
      hint:
        statusCode === 503
          ? 'Configure GOOGLE_CLOUD_PROJECT and GOOGLE_CLOUD_LOCATION with Application Default Credentials for Vertex AI.'
          : 'Check Vertex AI IAM permissions (roles/aiplatform.user), quota, and network connectivity.',
    });
  }
});

/** Real Gemini adaptive replanning endpoint (main offer expired + Usman Rs 1,000 joined) */
app.post('/api/agent/replan', async (req: Request, res: Response) => {
  const parsed = validateAgentRequest(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const result = await runGeminiAgent({
      ...parsed.value,
      mode: 'replan',
    });
    res.json(result);
  } catch (err) {
    const statusCode =
      (err as { statusCode?: number }).statusCode && Number.isInteger((err as { statusCode?: number }).statusCode)
        ? (err as { statusCode: number }).statusCode
        : 502;
    const message =
      err instanceof Error ? err.message : 'Unexpected server error during Gemini replan.';
    res.status(statusCode).json({
      error: message,
      hint:
        statusCode === 503
          ? 'Configure GOOGLE_CLOUD_PROJECT and GOOGLE_CLOUD_LOCATION with Application Default Credentials for Vertex AI.'
          : 'Check Vertex AI IAM permissions (roles/aiplatform.user), quota, and network connectivity.',
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Group Decision Agent server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
