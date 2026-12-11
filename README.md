# Asisten AI Full-Stack (React + TypeScript + Multi-Provider AI)

Starter project UI chatbot dengan frontend React/Vite, backend Express/TypeScript, dan dukungan **multi-provider AI** (termasuk provider gratis/free tier dan lokal). Bisa ekstrak teks PDF/DOCX/XLSX/CSV/TXT/MD dan meneruskan gambar PNG/JPG/WEBP sebagai image input. Maksimal 8 file, 15 MB per file.

## Provider yang Didukung
- **Google Gemini** (`gemini`) — ada free tier di Google AI Studio (`aistudio.google.com`), mendukung teks & gambar
- **Groq** (`groq`) — ada free tier cepat di `console.groq.com`
- **OpenRouter** (`openrouter`) — banyak model gratis berakhiran `:free` dari `openrouter.ai`
- **Ollama** (`ollama`) — 100% gratis & lokal tanpa API key
- **Anthropic Claude** (`anthropic`) — mendukung API key Anthropic dan custom `baseURL`
- **OpenAI** (`openai`) — mendukung API key OpenAI dan custom `baseURL`
- **Custom OpenAI-Compatible** (`custom`) — untuk LM Studio, vLLM, DeepSeek, Mistral, Together, dll.

## Prasyarat
- Node.js 20+ dan npm
- Salah satu API key dari provider di atas (atau Ollama terpasang lokal)

## Instalasi Windows
1. Buka terminal (PowerShell/CMD) di folder `asisten-ai`.
2. Jalankan `npm install`.
3. Salin `server/.env.example` menjadi `server/.env`, atur `AI_PROVIDER` dan API key provider yang ingin dipakai (atau langsung masukkan API key di menu **Pengaturan AI** pada web).
4. Jalankan `npm run dev`.
5. Buka `http://localhost:5173`.

## Commands
- `npm run dev` — frontend + backend dev servers
- `npm run build` — build frontend dan compile backend
- `npm start` — jalankan server produksi (menyajikan `client/dist` sekaligus `/api/*`)
- API health: `http://localhost:3001/api/health`
- Daftar provider: `http://localhost:3001/api/providers`

## Deploy ke Render
Project ini sudah dilengkapi `render.yaml`:
1. Buka [dashboard.render.com](https://dashboard.render.com), pilih **New + → Blueprint** (atau **Web Service**).
2. Hubungkan repo GitHub ini.
3. Opsional: isi environment variable seperti `GEMINI_API_KEY`, `GROQ_API_KEY`, atau `OPENROUTER_API_KEY` di Render (atau pengguna tetap bisa mengisi API key masing-masing lewat menu **Pengaturan AI** di web).
4. Build command: `npm install --include=dev && npm run build`, Start command: `npm start`.

## Catatan
- API key sebaiknya disimpan pada `server/.env`; pengaturan UI menerima key per sesi di memori browser (tidak menyimpannya ke `localStorage`).
- Jika suatu provider/model menolak input gambar, pilih provider/model yang mendukung vision (misalnya `gemini-2.5-flash` atau `gpt-4o-mini`).
- Hindari mengunggah dokumen rahasia ke API eksternal (untuk privasi penuh, gunakan **Ollama** lokal).
