import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import mammoth from 'mammoth';
import pdf from 'pdf-parse';
import * as XLSX from 'xlsx';
import {
  type ChatHistoryItem,
  type ImageAttachment,
  ProviderConfigError,
  generateProviderReply,
  getPublicProviders,
  resolveProviderConfig,
} from './providers.js';

const CLIENT_ORIGIN =
  process.env.CLIENT_ORIGIN || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173';
const SYSTEM_PROMPT =
  'Kamu adalah Asisten AI yang ramah, membantu, menjawab dalam bahasa pengguna. Untuk file, analisis hanya berdasarkan konten yang tersedia dan beri tahu jika data kurang.';

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 8 },
});

function parseHistory(raw: unknown): ChatHistoryItem[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ChatHistoryItem =>
          Boolean(item) &&
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.content === 'string' &&
          item.content.trim().length > 0
      )
      .slice(-20);
  } catch {
    return [];
  }
}

async function extractAttachments(files: Express.Multer.File[]): Promise<{
  extractedText: string;
  images: ImageAttachment[];
}> {
  let extractedText = '';
  const images: ImageAttachment[] = [];

  for (const f of files) {
    const name = f.originalname;
    const ext = name.toLowerCase().split('.').pop() || '';

    if (ext === 'pdf') {
      const parsed = await pdf(f.buffer);
      extractedText += `\n\n[PDF: ${name}]\n${parsed.text.slice(0, 50000)}`;
    } else if (ext === 'docx') {
      const parsed = await mammoth.extractRawText({ buffer: f.buffer });
      extractedText += `\n\n[DOCX: ${name}]\n${parsed.value.slice(0, 50000)}`;
    } else if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
      const wb = XLSX.read(f.buffer, { type: 'buffer' });
      extractedText += `\n\n[Spreadsheet: ${name}]\n`;
      for (const sheet of wb.SheetNames) {
        extractedText += `Sheet ${sheet}:\n${XLSX.utils
          .sheet_to_csv(wb.Sheets[sheet])
          .slice(0, 30000)}\n`;
      }
    } else if (ext === 'txt' || ext === 'md') {
      extractedText += `\n\n[Text: ${name}]\n${f.buffer.toString('utf8').slice(0, 50000)}`;
    } else if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp') {
      const mimeType: ImageAttachment['mimeType'] =
        ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : (`image/${ext}` as 'image/png' | 'image/webp');
      images.push({ name, mimeType, base64: f.buffer.toString('base64') });
    } else {
      extractedText += `\n\n[File ${name}: tipe file ini belum diproses oleh extractor starter.]`;
    }
  }

  return { extractedText, images };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'Asisten AI server' });
});

app.get('/api/providers', (_req, res) => {
  res.json(getPublicProviders());
});

app.post('/api/chat', upload.array('files', 8), async (req, res) => {
  try {
    const config = resolveProviderConfig({
      provider: typeof req.body.provider === 'string' ? req.body.provider : undefined,
      apiKey: typeof req.body.apiKey === 'string' ? req.body.apiKey : undefined,
      model: typeof req.body.model === 'string' ? req.body.model : undefined,
      baseUrl: typeof req.body.baseUrl === 'string' ? req.body.baseUrl : undefined,
    });

    const message = String(req.body.message || '').trim();
    const history = parseHistory(req.body.history);
    const files = (req.files as Express.Multer.File[] | undefined) || [];
    const { extractedText, images } = await extractAttachments(files);

    const textParts: string[] = [];
    if (message) textParts.push(message);
    if (extractedText) textParts.push(`Konten file terlampir (ekstraksi):\n${extractedText}`);
    const userText =
      textParts.join('\n\n') || 'Tolong bantu analisis lampiran yang saya unggah.';

    const reply = await generateProviderReply(config, {
      systemPrompt: SYSTEM_PROMPT,
      history,
      userText,
      images,
      clientOrigin: CLIENT_ORIGIN,
    });

    res.json({
      reply,
      provider: config.spec.id,
      model: config.model,
    });
  } catch (err) {
    console.error(err);
    if (err instanceof ProviderConfigError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : 'Kesalahan server tidak diketahui';
    res.status(500).json({ error: message });
  }
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistDir = path.resolve(__dirname, '../../client/dist');
const clientIndexPath = path.join(clientDistDir, 'index.html');

if (fs.existsSync(clientIndexPath)) {
  app.use(express.static(clientDistDir));
  app.get(/^\/(?!api(?:\/|$)).*/, (_req, res) => {
    res.sendFile(clientIndexPath);
  });
} else {
  app.get('/', (_req, res) => {
    res
      .status(200)
      .type('html')
      .send(
        '<h2>Asisten AI Backend berjalan</h2><p>Buka tampilan web di <a href="http://localhost:5173">http://localhost:5173</a> (mode dev) atau jalankan <code>npm run build</code>.</p>'
      );
  });
}

const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`Asisten AI server berjalan di http://localhost:${port}`));
