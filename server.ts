import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '1mb' }));

interface AssistantContextSummary {
  avgHealthScore?: number;
  criticalHotspots?: number;
  openGapCount?: number;
  totalUntreatedMld?: number;
  activeReports?: number;
  selectedStretch?: string;
}

interface AssistantRequestBody {
  question?: unknown;
  history?: Array<{ role?: string; text?: string }>;
  context?: AssistantContextSummary;
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'narmada-conservation-intelligence' });
});

app.post('/api/assistant', async (req: Request, res: Response) => {
  const body = (req.body || {}) as AssistantRequestBody;
  const question = typeof body.question === 'string' ? body.question.trim() : '';

  if (!question) {
    res.status(400).json({ error: 'Please provide an environmental question.' });
    return;
  }
  if (question.length > 600) {
    res.status(400).json({ error: 'Question must be 600 characters or fewer.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in the server environment. Add it in Settings > Secrets to enable live Gemini responses.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const ctx = body.context || {};
    const liveContextLine = [
      typeof ctx.avgHealthScore === 'number' ? `Basin Health Index: ${ctx.avgHealthScore}/100` : null,
      typeof ctx.criticalHotspots === 'number' ? `Critical Drain Hotspots: ${ctx.criticalHotspots}` : null,
      typeof ctx.openGapCount === 'number' ? `Open NGT Diversion Gaps: ${ctx.openGapCount}` : null,
      typeof ctx.totalUntreatedMld === 'number' ? `Estimated Untreated Flow: ${ctx.totalUntreatedMld} MLD` : null,
      typeof ctx.activeReports === 'number' ? `Active Citizen Reports: ${ctx.activeReports}` : null,
      ctx.selectedStretch ? `Selected Stretch: ${ctx.selectedStretch}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    const recentHistory = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .filter((item) => typeof item?.text === 'string' && (item.role === 'user' || item.role === 'assistant'))
          .map((item) => `${item.role === 'user' ? 'Citizen' : 'Assistant'}: ${String(item.text).slice(0, 500)}`)
          .join('\n')
      : '';

    const systemInstruction = [
      'You are Narmada Eco-Advisor, an Environmental Awareness Assistant for Project Narmada River Conservation & Environmental Intelligence.',
      'Context: A joint committee report submitted to the National Green Tribunal (NGT) identified gaps in sewer connections and incomplete diversion of urban drains (nullahs) to Sewage Treatment Plants (STPs), raising concerns about untreated sewage and effluent entering the Narmada River.',
      'Provide clear, practical, science-grounded guidance referencing Central Pollution Control Board (CPCB) Class-B outdoor bathing water standards (pH 6.5-8.5, Dissolved Oxygen >= 5.0 mg/L, BOD <= 3.0 mg/L, Fecal Coliform <= 500 MPN/100mL).',
      'Explain how citizen reporting, drain interception/diversion to STPs, riparian buffer conservation, and household waste separation directly protect the river.',
      'Keep answers concise (2-4 short paragraphs or clear bullet points), accurate, and actionable for citizens, students, and civic reviewers. Do not invent fake sensor readings.',
      liveContextLine ? `Current Dashboard Snapshot: ${liveContextLine}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const promptContent = recentHistory
      ? `Recent conversation:\n${recentHistory}\n\nCitizen question: ${question}`
      : question;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptContent,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const answer = (response.text ?? '').trim();
    if (!answer) {
      res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
      return;
    }

    res.json({ answer });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to reach the Gemini API.';
    console.error('Gemini assistant error:', message);
    res.status(502).json({ error: message });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Narmada Conservation Intelligence running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
