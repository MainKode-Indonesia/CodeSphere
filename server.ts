/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function extractCodeBlock(text: string): string {
  const match = text.match(/```(?:[a-zA-Z0-9_+-]+)?\s*\n([\s\S]*?)```/);
  if (match && match[1] !== undefined) {
    return match[1].trimEnd();
  }
  return text.trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/ai/edit', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.',
        });
        return;
      }

      const { filePath, fileContent, prompt } = req.body ?? {};

      if (typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }
      if (prompt.length > 4000) {
        res.status(400).json({ error: 'Prompt is too long (max 4000 characters).' });
        return;
      }

      const safePath = typeof filePath === 'string' ? filePath.slice(0, 256) : 'file.txt';
      const safeContent = typeof fileContent === 'string' ? fileContent.slice(0, 500000) : '';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are an expert software engineer inside CodeSphere IDE. Update the provided file according to the user request. Return ONLY the complete updated file content inside a single markdown code block with no extra commentary.',
        input: `File: ${safePath}\n\nCurrent file content:\n\`\`\`\n${safeContent}\n\`\`\`\n\nUser request: ${prompt.trim()}`,
        store: false,
      });

      const rawText = interaction.output_text ?? '';
      if (!rawText.trim()) {
        res.status(502).json({ error: 'The model returned an empty response.' });
        return;
      }

      res.json({ code: extractCodeBlock(rawText), rawText });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI code generation failed.';
      console.error('Server /api/ai/edit error:', err);
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CodeSphere server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
