import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Plus,
  Paperclip,
  Send,
  Settings,
  Sparkles,
  MessageSquare,
  PanelLeftClose,
  FileText,
  Image as ImageIcon,
  X,
  LoaderCircle,
  ChevronDown,
} from 'lucide-react';

type Message = {
  role: 'user' | 'assistant';
  content: string;
  files?: string[];
};

type ProviderInfo = {
  id: string;
  label: string;
  defaultModel: string;
  suggestedModels: string[];
  defaultBaseUrl: string;
  requiresApiKey: boolean;
  supportsBaseUrl: boolean;
  keyPlaceholder: string;
  badge: string;
  hint: string;
  hasServerKey: boolean;
  serverModel: string;
  serverBaseUrl: string;
};

type ProviderOverride = {
  apiKey: string;
  model: string;
  baseUrl: string;
};

const FALLBACK_PROVIDERS: ProviderInfo[] = [
  {
    id: 'gemini',
    label: 'Google Gemini',
    defaultModel: 'gemini-2.5-flash',
    suggestedModels: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    defaultBaseUrl: '',
    requiresApiKey: true,
    supportsBaseUrl: false,
    keyPlaceholder: 'AIza...',
    badge: 'Gratis (Free Tier)',
    hint: 'Mendukung teks & gambar. Dapatkan API key gratis di Google AI Studio.',
    hasServerKey: false,
    serverModel: 'gemini-2.5-flash',
    serverBaseUrl: '',
  },
];

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [attached, setAttached] = useState<File[]>([]);
  const [providers, setProviders] = useState<ProviderInfo[]>(FALLBACK_PROVIDERS);
  const [providerId, setProviderId] = useState('gemini');
  const [overrides, setOverrides] = useState<Record<string, ProviderOverride>>({});
  const [showSettings, setShowSettings] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const picker = useRef<HTMLInputElement>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/providers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.providers?.length) return;
        setProviders(data.providers);
        if (data.defaultProvider) setProviderId(data.defaultProvider);
      })
      .catch(() => {
        // Ignore initial fetch errors when backend is still starting up.
      });
    return () => {
      active = false;
    };
  }, []);

  const currentProvider =
    providers.find((p) => p.id === providerId) || providers[0] || FALLBACK_PROVIDERS[0];
  const currentOverride = overrides[currentProvider.id] || {
    apiKey: '',
    model: '',
    baseUrl: '',
  };

  const activeModel = currentOverride.model || currentProvider.serverModel || currentProvider.defaultModel;
  const activeBaseUrl = currentOverride.baseUrl || currentProvider.serverBaseUrl || currentProvider.defaultBaseUrl;
  const hasActiveKey = Boolean(currentOverride.apiKey.trim() || currentProvider.hasServerKey || !currentProvider.requiresApiKey);

  function updateOverride(patch: Partial<ProviderOverride>) {
    setOverrides((prev) => ({
      ...prev,
      [currentProvider.id]: {
        apiKey: prev[currentProvider.id]?.apiKey || '',
        model: prev[currentProvider.id]?.model || '',
        baseUrl: prev[currentProvider.id]?.baseUrl || '',
        ...patch,
      },
    }));
  }

  async function send() {
    const q = prompt.trim();
    if (!q && !attached.length) return;
    const currentFiles = attached;
    const priorHistory = messages.map((m) => ({ role: m.role, content: m.content }));

    setMessages((m) => [
      ...m,
      {
        role: 'user',
        content: q || 'Tolong analisis file yang saya lampirkan.',
        files: currentFiles.map((f) => f.name),
      },
    ]);
    setPrompt('');
    setAttached([]);
    setBusy(true);

    try {
      const form = new FormData();
      form.append('message', q);
      form.append('provider', currentProvider.id);
      if (currentOverride.apiKey.trim()) form.append('apiKey', currentOverride.apiKey.trim());
      if (currentOverride.model.trim()) form.append('model', currentOverride.model.trim());
      if (currentOverride.baseUrl.trim()) form.append('baseUrl', currentOverride.baseUrl.trim());
      if (priorHistory.length > 0) form.append('history', JSON.stringify(priorHistory));
      currentFiles.forEach((f) => form.append('files', f));

      const r = await fetch('/api/chat', { method: 'POST', body: form });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Permintaan gagal');
      setMessages((m) => [...m, { role: 'assistant', content: data.reply }]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: `Terjadi kesalahan (${currentProvider.label}): ${
            e instanceof Error ? e.message : 'Tidak diketahui'
          }. Pastikan backend berjalan dan konfigurasi API key/model di Pengaturan atau server/.env sudah benar.`,
        },
      ]);
    } finally {
      setBusy(false);
      setTimeout(() => bottom.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }

  function fresh() {
    setMessages([]);
    setPrompt('');
    setAttached([]);
  }

  return (
    <div className="shell">
      {sidebar && (
        <aside className="sidebar">
          <div className="brand">
            <div className="brandmark">
              <Sparkles size={19} />
            </div>
            <span>Asisten AI</span>
            <button
              className="iconbtn sidebarhide"
              onClick={() => setSidebar(false)}
              title="Tutup sidebar"
            >
              <PanelLeftClose size={18} />
            </button>
          </div>
          <button className="newchat" onClick={fresh}>
            <Plus size={18} /> Chat baru
          </button>
          <div className="side-label">MENU</div>
          <div className="sideitem active">
            <MessageSquare size={17} /> Chat
          </div>
          <div className="sideitem" onClick={() => setShowSettings(true)}>
            <Settings size={17} /> Pengaturan AI
          </div>
          <div className="sidebottom">
            <div className="avatar">AI</div>
            <div>
              <strong>{currentProvider.label}</strong>
              <small>{activeModel}</small>
            </div>
            <button className="iconbtn" onClick={() => setShowSettings(true)} title="Pengaturan">
              <Settings size={17} />
            </button>
          </div>
        </aside>
      )}

      <main className="main">
        <header className="topbar">
          {!sidebar && (
            <button className="iconbtn" onClick={() => setSidebar(true)} title="Buka sidebar">
              <PanelLeftClose size={18} />
            </button>
          )}
          <button className="model modelbtn" onClick={() => setShowSettings(true)} title="Ganti provider atau model AI">
            <span className={`statusdot ${hasActiveKey ? '' : 'warn'}`} />
            <span>{currentProvider.label}</span>
            <span className="modeltag">{activeModel}</span>
            <ChevronDown size={14} />
          </button>
          <button className="iconbtn" onClick={() => setShowSettings(true)} title="Pengaturan">
            <Settings size={18} />
          </button>
        </header>

        {messages.length === 0 ? (
          <section className="welcome">
            <div className="welcomeicon">
              <Sparkles size={30} />
            </div>
            <h1>Ada yang bisa saya bantu?</h1>
            <p>
              Asisten AI multi-provider untuk berdiskusi, mengolah ide, dan menganalisis dokumen atau gambar.
            </p>
            <div className="suggestions">
              <button onClick={() => setPrompt('Bantu saya merangkum dokumen yang akan saya unggah.')}>
                <FileText size={18} />
                <span>
                  <b>Ringkas dokumen</b>
                  <small>Ambil poin penting dari file</small>
                </span>
              </button>
              <button onClick={() => setPrompt('Bantu saya menulis dan menyempurnakan sebuah tulisan.')}>
                <MessageSquare size={18} />
                <span>
                  <b>Menulis &amp; revisi</b>
                  <small>Rapikan teks atau buat draft</small>
                </span>
              </button>
              <button onClick={() => setPrompt('Jelaskan gambar atau file yang saya lampirkan.')}>
                <ImageIcon size={18} />
                <span>
                  <b>Analisis lampiran</b>
                  <small>Unggah file untuk dibahas</small>
                </span>
              </button>
            </div>
          </section>
        ) : (
          <section className="conversation">
            {messages.map((m, i) => (
              <div className={`message ${m.role}`} key={i}>
                <div className="msgavatar">{m.role === 'assistant' ? <Bot size={17} /> : <span>Anda</span>}</div>
                <div className="msgbody">
                  <div className="msgname">
                    {m.role === 'assistant' ? `Asisten AI (${currentProvider.label})` : 'Anda'}
                  </div>
                  {m.files?.map((f) => (
                    <div className="filepill" key={f}>
                      <FileText size={14} />
                      {f}
                    </div>
                  ))}
                  <div className="msgtext">{m.content}</div>
                </div>
              </div>
            ))}
            {busy && (
              <div className="message assistant">
                <div className="msgavatar">
                  <Bot size={17} />
                </div>
                <div className="msgbody">
                  <div className="msgname">Asisten AI ({currentProvider.label})</div>
                  <div className="thinking">
                    <LoaderCircle size={16} /> Sedang berpikir...
                  </div>
                </div>
              </div>
            )}
            <div ref={bottom} />
          </section>
        )}

        <div className="composerwrap">
          <div className="composer">
            {attached.length > 0 && (
              <div className="attached">
                {attached.map((f, i) => (
                  <span className="filepill" key={i}>
                    <FileText size={14} />
                    {f.name}
                    <button onClick={() => setAttached((a) => a.filter((_, j) => j !== i))}>
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={`Tanyakan apa saja ke ${currentProvider.label}...`}
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <div className="composeractions">
              <button
                className="attachbtn"
                onClick={() => picker.current?.click()}
                title="Lampirkan file"
              >
                <Paperclip size={18} />
                <span>Unggah</span>
              </button>
              <input
                ref={picker}
                type="file"
                multiple
                hidden
                accept=".txt,.md,.pdf,.docx,.xlsx,.csv,.png,.jpg,.jpeg,.webp"
                onChange={(e) => setAttached((a) => [...a, ...Array.from(e.target.files || [])])}
              />
              <span className="hint">Enter untuk kirim · Shift+Enter baris baru</span>
              <button
                className="sendbtn"
                disabled={busy || (!prompt.trim() && !attached.length)}
                onClick={send}
              >
                <Send size={17} />
              </button>
            </div>
          </div>
          <div className="disclaimer">AI dapat membuat kesalahan. Periksa kembali informasi penting.</div>
        </div>
      </main>

      {showSettings && (
        <div className="overlay" onClick={() => setShowSettings(false)}>
          <div className="settings" onClick={(e) => e.stopPropagation()}>
            <div className="settingshead">
              <h2>Pengaturan Provider AI</h2>
              <button className="iconbtn" onClick={() => setShowSettings(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="field">
              <div className="labelrow">
                <label htmlFor="provider-select">Provider</label>
                <span className="badge">{currentProvider.badge}</span>
              </div>
              <select
                id="provider-select"
                value={currentProvider.id}
                onChange={(e) => setProviderId(e.target.value)}
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.badge}
                  </option>
                ))}
              </select>
              <p className="fieldhint">{currentProvider.hint}</p>
            </div>

            <div className="field">
              <div className="labelrow">
                <label htmlFor="api-key-input">
                  API Key {currentProvider.requiresApiKey ? '' : '(Opsional)'}
                </label>
                {currentProvider.hasServerKey && (
                  <span className="serverbadge">Key server/.env aktif</span>
                )}
              </div>
              <input
                id="api-key-input"
                type="password"
                placeholder={
                  currentProvider.hasServerKey
                    ? 'Kosongkan untuk pakai key dari server/.env'
                    : currentProvider.keyPlaceholder
                }
                value={currentOverride.apiKey}
                onChange={(e) => updateOverride({ apiKey: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="model-input">Model</label>
              <input
                id="model-input"
                type="text"
                placeholder={currentProvider.serverModel || currentProvider.defaultModel}
                value={currentOverride.model}
                onChange={(e) => updateOverride({ model: e.target.value })}
              />
              {currentProvider.suggestedModels.length > 0 && (
                <div className="chips">
                  {currentProvider.suggestedModels.map((m) => (
                    <button
                      type="button"
                      key={m}
                      className={`chip ${activeModel === m ? 'active' : ''}`}
                      onClick={() => updateOverride({ model: m })}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {currentProvider.supportsBaseUrl && (
              <div className="field">
                <label htmlFor="baseurl-input">
                  Base URL {currentProvider.id === 'custom' ? '(Wajib)' : '(Opsional)'}
                </label>
                <input
                  id="baseurl-input"
                  type="text"
                  placeholder={activeBaseUrl || 'https://api.example.com/v1'}
                  value={currentOverride.baseUrl}
                  onChange={(e) => updateOverride({ baseUrl: e.target.value })}
                />
              </div>
            )}

            <p className="settingsnote">
              API key di sini hanya disimpan sementara di memori browser (tidak di localStorage). Untuk pemakaian permanen, simpan key di <code>server/.env</code>.
            </p>
            <button className="savebtn" onClick={() => setShowSettings(false)}>
              Selesai
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
