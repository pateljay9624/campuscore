import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '4mb' }));

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please attach a key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getImageBetaClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please select a paid API key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      timeout: 300_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('not configured')) {
    return {
      status: 403,
      message: 'API key missing or unauthorized. Please verify your key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached. Please ensure a billing-enabled paid key is selected in Settings > Secrets.',
    };
  }
  return { status: 500, message: raw || 'Upstream generation failed.' };
}

// Campus FAQ Helpdesk Chatbot (Interactions API, gemini-helium)
app.post('/api/campus-chat', async (req: Request, res: Response) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const campusContext = typeof req.body?.campusContext === 'string' ? req.body.campusContext.slice(0, 6000) : '';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

    if (!message || message.length > 1500) {
      res.status(400).json({ error: 'Please enter a concise question (1–1500 characters).' });
      return;
    }

    const ai = getAiClient();
    const systemInstruction = [
      'You are the CampusCore Helpdesk Assistant for students, faculty, and administrators.',
      'Answer clearly, concisely, and practically using the provided live campus context (notices, events, academic dates, college details).',
      'If a question asks about something not listed in the campus context, state what is known and advise checking the Notice Board or submitting a grievance/inquiry ticket.',
      'Keep responses brief (under 140 words) using plain, helpful language.',
      campusContext ? `\nLive Campus Context:\n${campusContext}` : '',
    ].join('\n');

    const transcript = history
      .filter((m: unknown): m is { role: string; text: string } =>
        Boolean(m && typeof m === 'object' && typeof (m as { text?: unknown }).text === 'string')
      )
      .map((m: { role: string; text: string }) => `${m.role === 'assistant' ? 'Helpdesk' : 'Student'}: ${m.text.slice(0, 500)}`)
      .join('\n');

    const promptInput = transcript ? `${transcript}\nStudent: ${message}` : message;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptInput,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'No response text was returned by the helpdesk service.' });
      return;
    }

    res.json({ reply });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Editable Layered SVG Generator (Nano Banana 3, v1beta, svg_layering)
app.post('/api/poster/generate', async (req: Request, res: Response) => {
  try {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const aspectRatioRaw = typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio : '3:4';
    const allowedRatios = new Set(['1:1', '3:4', '4:3', '16:9', '9:16']);
    const aspectRatio = allowedRatios.has(aspectRatioRaw) ? aspectRatioRaw : '3:4';

    if (!prompt || prompt.length > 1000) {
      res.status(400).json({ error: 'Please describe the event poster or graphic (1–1000 characters).' });
      return;
    }

    const imageBetaAi = getImageBetaClient();
    const interaction = await imageBetaAi.interactions.create({
      model: 'gemini-nano-banana-3',
      input: `Create a clean, modern university event poster graphic with clearly separated semantic <g> layers (background, geometric shapes, focal illustration, and crisp editable <text> title/subtitle layers). Style: crisp Indigo, Teal, and Slate editorial campus graphic. Brief: ${prompt}`,
      response_format: {
        type: 'image',
        aspect_ratio: aspectRatio as '1:1' | '3:4' | '4:3' | '16:9' | '9:16',
      },
      generation_config: {
        image_config: {
          task: 'svg_layering',
        },
        thinking_level: 'medium',
      },
      store: false,
    });

    let svgCode: string | null = null;
    let previewUrl: string | null = null;

    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'image' && block.data) {
            if (block.mime_type === 'image/svg+xml') {
              svgCode = Buffer.from(block.data, 'base64').toString('utf-8');
            } else {
              const mime = block.mime_type || 'image/png';
              previewUrl = `data:${mime};base64,${block.data}`;
            }
          }
        }
      }
    }

    if (!svgCode && interaction.output_image?.mime_type === 'image/svg+xml' && interaction.output_image.data) {
      svgCode = Buffer.from(interaction.output_image.data, 'base64').toString('utf-8');
    } else if (!previewUrl && interaction.output_image?.data) {
      previewUrl = `data:${interaction.output_image.mime_type || 'image/png'};base64,${interaction.output_image.data}`;
    }

    if (!svgCode) {
      res.status(502).json({
        error: 'The model did not return a layered SVG block. Try describing clearer geometric poster elements.',
        previewUrl,
      });
      return;
    }

    res.json({ svg: svgCode, previewUrl });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Simple health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, app: 'CampusCore' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-hmr-ws-client',
          enforce: 'post',
          transform(code: string, id: string) {
            if (id.includes('vite/dist/client/client.mjs')) {
              return code
                .replace('await wsTransport.connect(handlers);', 'return;')
                .replace('await wsTransport.disconnect();', 'return;')
                .replace('wsTransport.send(data);', 'return;');
            }
            return null;
          },
        },
      ],
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use((_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusCore server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
