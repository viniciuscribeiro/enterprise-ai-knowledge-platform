import { useEffect, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import type { Document, Citation, Chat } from "./types";
import { createApi } from "./api";
let token = sessionStorage.getItem("folio-token") || "";
const api = createApi(() => token);
function App() {
  const [connected, setConnected] = useState(false),
    [user, setUser] = useState<{ organization: string; email: string }>(),
    [documents, setDocuments] = useState<Document[]>([]),
    [history, setHistory] = useState<Chat[]>([]),
    [current, setCurrent] = useState<Chat>(),
    [citation, setCitation] = useState<Citation>(),
    [page, setPage] = useState("ask"),
    [question, setQuestion] = useState(
      "Qual é a antecedência mínima para solicitar férias?",
    ),
    [mode, setMode] = useState("extractive"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [theme, setTheme] = useState(
      localStorage.getItem("folio-theme") || "light",
    );
  const [title, setTitle] = useState(""),
    [text, setText] = useState(""),
    [source, setSource] = useState("synthetic:user"),
    [size, setSize] = useState(120),
    [overlap, setOverlap] = useState(20),
    [embedding, setEmbedding] = useState("local"),
    [file, setFile] = useState<File | null>(null),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [register, setRegister] = useState(false);
  async function load() {
    const [me, d, h] = await Promise.all([
      api<{ organization: string; email: string }>("/me"),
      api<Document[]>("/documents"),
      api<Chat[]>("/history"),
    ]);
    setUser(me);
    setDocuments(d);
    setHistory(h);
    setConnected(true);
  }
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (token) action(load);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("folio-theme", theme);
  }, [theme]);
  async function auth(e: FormEvent) {
    e.preventDefault();
    await action(async () => {
      const data = await api<{ token: string }>(
        "/auth/" + (register ? "register" : "login"),
        "POST",
        { email, password },
      );
      token = data.token;
      sessionStorage.setItem("folio-token", token);
      await load();
    });
  }
  async function ask(e: FormEvent) {
    e.preventDefault();
    await action(async () => {
      const data = await api<Chat>("/chat", "POST", {
        question,
        mode,
        limit: 4,
      });
      setCurrent({ ...data, question });
      setCitation(data.citations[0]);
      await load();
    });
  }
  async function ingest(e: FormEvent) {
    e.preventDefault();
    await action(async () => {
      await api("/documents/text", "POST", {
        title,
        text,
        source,
        chunk_size: size,
        overlap,
        embedding,
      });
      setTitle("");
      setText("");
      setNotice(
        "Documento processado. Os trechos já estão disponíveis para consulta.",
      );
      await load();
    });
  }
  return (
    <div className="app">
      <aside>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setPage("ask");
          }}
        >
          <span className="brand-icon">f</span> folio
          <span className="brand-dot">.</span>
        </a>
        <div className="workspace-label">
          <span className="workspace-icon">A</span>
          <div>
            Knowledge workspace
            <small>
              {user
                ? "Org. " + user.organization.slice(0, 8)
                : "Ambiente local"}
            </small>
          </div>
        </div>
        <p className="nav-label">EXPLORE SEU CONHECIMENTO</p>
        <nav>
          {[
            ["ask", "✦", "Pergunte ao acervo"],
            ["library", "▤", "Biblioteca"],
            ["history", "◷", "Conversas"],
          ].map(([id, icon, label]) => (
            <button
              className={page === id ? "nav selected" : "nav"}
              key={id}
              onClick={() => setPage(id)}
            >
              <span>{icon}</span>
              {label}
              {id === "library" && <b>{documents.length}</b>}
            </button>
          ))}
        </nav>
        <div className="side-note">
          <span>◇</span>
          <b>Evidence first.</b>
          <p>
            Cada resposta começa nas fontes. Cada fonte pertence ao seu
            workspace.
          </p>
        </div>
        <div className="side-bottom">
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            {theme === "light" ? "☾ Tema escuro" : "☀ Tema claro"}
          </button>
          {connected && (
            <button
              onClick={() => {
                token = "";
                sessionStorage.removeItem("folio-token");
                setConnected(false);
                setDocuments([]);
                setHistory([]);
                setCurrent(undefined);
                setCitation(undefined);
              }}
            >
              Sair
            </button>
          )}
          <small>Independent AI engineering project</small>
        </div>
      </aside>
      <main>
        <header>
          <span>Enterprise AI Knowledge Platform</span>
          <div>
            <i className={connected ? "online" : ""} />
            {connected ? "Workspace conectado" : "Aguardando conexão"}
            <span className="header-badge">LOCAL EDITION</span>
          </div>
        </header>
        <div className="content">
          <section className="intro">
            <div className="eyebrow">YOUR KNOWLEDGE, CONNECTED</div>
            <h1>
              {page === "ask" ? (
                <>
                  Boas respostas.
                  <br />
                  <em>Fontes à vista.</em>
                </>
              ) : page === "library" ? (
                <>
                  Seu acervo.
                  <br />
                  <em>Pronto para conversar.</em>
                </>
              ) : (
                <>
                  Conversas que
                  <br />
                  <em>deixam evidências.</em>
                </>
              )}
            </h1>
            <p>
              Encontre contexto, conecte informações e transforme documentos em
              respostas rastreáveis.
            </p>
          </section>
          {!connected && (
            <section className="login-card">
              <div>
                <span className="section-index">01 / COMECE AQUI</span>
                <h2>Um espaço para suas perguntas.</h2>
                <p>
                  A demonstração cria uma organização isolada. Os dados
                  sintéticos são carregados apenas quando você solicitar.
                </p>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    action(async () => {
                      const data = await api<{ token: string }>(
                        "/auth/demo",
                        "POST",
                      );
                      token = data.token;
                      sessionStorage.setItem("folio-token", token);
                      await load();
                    })
                  }
                >
                  Explorar demonstração →
                </button>
                <p className="micro">
                  Processamento local · Sem serviços pagos · Sem dados privados
                </p>
              </div>
              <form onSubmit={auth}>
                <h3>
                  {register ? "Criar conta local" : "Voltar ao seu acervo"}
                </h3>
                <label>
                  E-mail
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                <label>
                  Senha (mínimo de 12 caracteres)
                  <input
                    required
                    minLength={12}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
                <div className="inline">
                  <button className="primary" disabled={busy}>
                    {register ? "Criar conta" : "Entrar"}
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setRegister(!register)}
                  >
                    {register ? "Já tenho conta" : "Criar conta"}
                  </button>
                </div>
              </form>
            </section>
          )}
          {error && (
            <div className="notice error" role="alert">
              {error}
              <button aria-label="Fechar erro" onClick={() => setError("")}>
                ×
              </button>
            </div>
          )}
          {notice && (
            <div className="notice" role="status">
              {notice}
              <button
                aria-label="Fechar mensagem"
                onClick={() => setNotice("")}
              >
                ×
              </button>
            </div>
          )}
          {connected && (
            <>
              <section className="stats">
                <div>
                  <span>DOCUMENTOS</span>
                  <b>{documents.length.toString().padStart(2, "0")}</b>
                  <small>No seu workspace</small>
                </div>
                <div>
                  <span>TRECHOS INDEXADOS</span>
                  <b>
                    {documents
                      .reduce((a, d) => a + d.chunks, 0)
                      .toString()
                      .padStart(2, "0")}
                  </b>
                  <small>Chunking configurável</small>
                </div>
                <div>
                  <span>CONVERSAS</span>
                  <b>{history.length.toString().padStart(2, "0")}</b>
                  <small>Com referências persistidas</small>
                </div>
                <div>
                  <span>QUARENTENA</span>
                  <b>
                    {documents
                      .reduce((a, d) => a + d.quarantined, 0)
                      .toString()
                      .padStart(2, "0")}
                  </b>
                  <small>Trechos suspeitos excluídos</small>
                </div>
              </section>
              {page === "ask" && (
                <>
                  <div className="ask-layout">
                    <section className="conversation">
                      <div className="section-top">
                        <h2>Converse com seu acervo</h2>
                        <span className="tag">SOURCE-GROUNDED</span>
                      </div>
                      {!documents.length && (
                        <div className="empty">
                          <div className="empty-symbol">▤</div>
                          <h3>Seu acervo começa com uma fonte.</h3>
                          <p>
                            Importe um documento ou experimente três políticas
                            corporativas inteiramente sintéticas.
                          </p>
                          <button
                            disabled={busy}
                            onClick={() =>
                              action(async () => {
                                await api("/demo/seed", "POST");
                                await load();
                                setNotice(
                                  "Três documentos sintéticos adicionados.",
                                );
                              })
                            }
                          >
                            Carregar acervo de demonstração +
                          </button>
                        </div>
                      )}
                      {documents.length > 0 && !current && (
                        <div className="suggestions">
                          <span className="mini-label">
                            UMA PERGUNTA PODE CONECTAR TUDO
                          </span>
                          <h3>O que você quer descobrir?</h3>
                          {[
                            "Qual é a antecedência mínima para solicitar férias?",
                            "Qual o limite de reembolso por dia?",
                            "Por quanto tempo os backups são retidos?",
                          ].map((q) => (
                            <button key={q} onClick={() => setQuestion(q)}>
                              {q}
                              <span>↗</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {current && (
                        <article className="answer">
                          <div className="question-bubble">
                            {current.question}
                          </div>
                          <div className="answer-heading">
                            <span className="answer-symbol">✦</span>
                            <b>
                              {current.mode === "extractive"
                                ? "Resposta extrativa · demonstração"
                                : "Resposta gerada · Ollama"}
                            </b>
                            <span>{current.latency_ms.toFixed(1)} ms</span>
                          </div>
                          <p className="answer-text">{current.answer}</p>
                          <div className="source-chips">
                            {current.citations.map((c, i) => (
                              <button
                                key={c.id}
                                onClick={() => setCitation(c)}
                                className={
                                  citation?.id === c.id ? "active" : ""
                                }
                              >
                                [{i + 1}] {c.title.split(" · ")[0]}
                              </button>
                            ))}
                          </div>
                          <p className="micro">
                            A recuperação local usa vetores lexicais e BM25.
                            Embeddings semânticos e geração exigem Ollama
                            configurado.
                          </p>
                        </article>
                      )}
                      <form className="question-form" onSubmit={ask}>
                        <label className="sr-only" htmlFor="question">
                          Sua pergunta
                        </label>
                        <textarea
                          id="question"
                          value={question}
                          onChange={(e) => setQuestion(e.target.value)}
                          minLength={3}
                          maxLength={2000}
                          placeholder="Faça uma pergunta aos documentos…"
                        />
                        <div className="composer-actions">
                          <label>
                            Modo
                            <select
                              value={mode}
                              onChange={(e) => setMode(e.target.value)}
                            >
                              <option value="extractive">
                                Extrativo · sem LLM
                              </option>
                              <option value="ollama">
                                Ollama · geração local
                              </option>
                            </select>
                          </label>
                          <button
                            className="primary"
                            disabled={busy || question.length < 3}
                          >
                            {busy ? "Consultando…" : "Perguntar ↗"}
                          </button>
                        </div>
                      </form>
                    </section>
                    <section className="source-panel">
                      <div className="section-top">
                        <h2>Evidence room</h2>
                        <span className="source-icon">▧</span>
                      </div>
                      {citation ? (
                        <>
                          <span className="mini-label">
                            TRECHO {citation.position + 1}
                          </span>
                          <h3>{citation.title}</h3>
                          <div className="source-origin">{citation.source}</div>
                          <blockquote>{citation.text}</blockquote>
                          <dl>
                            <dt>Score de recuperação</dt>
                            <dd>{citation.score.toFixed(5)}</dd>
                            <dt>Método</dt>
                            <dd>BM25 + vetores / RRF</dd>
                            <dt>Reranking</dt>
                            <dd>Cobertura dos termos</dd>
                          </dl>
                          <p className="micro">
                            O score ordena candidatos; não representa
                            probabilidade de correção.
                          </p>
                        </>
                      ) : (
                        <div className="source-empty">
                          <span>❝</span>
                          <p>
                            As fontes da resposta
                            <br />
                            aparecerão aqui.
                          </p>
                          <small>Trechos visíveis. Contexto preservado.</small>
                        </div>
                      )}
                      <div className="security-note">
                        <b>◇ Isolamento por organização</b>
                        <p>
                          Documentos, consultas e histórico são filtrados pelo
                          tenant da sessão autenticada.
                        </p>
                      </div>
                    </section>
                  </div>
                </>
              )}
              {page === "library" && (
                <>
                  <div className="section-top">
                    <h2>Document library</h2>
                    <button
                      disabled={busy}
                      onClick={() =>
                        action(async () => {
                          await api("/demo/seed", "POST");
                          await load();
                          setNotice("Documentos sintéticos adicionados.");
                        })
                      }
                    >
                      + Acervo sintético
                    </button>
                  </div>
                  <div className="document-grid">
                    {documents.map((doc) => (
                      <article className="document-card" key={doc.id}>
                        <div className="document-symbol">▤</div>
                        <h3>{doc.title}</h3>
                        <p>{doc.source}</p>
                        <div className="document-meta">
                          <span>{doc.chunks} trechos</span>
                          <span>
                            {doc.characters.toLocaleString()} caracteres
                          </span>
                        </div>
                        <small>{doc.embedding_model}</small>
                        {doc.quarantined > 0 && (
                          <p className="quarantine">
                            {doc.quarantined} trecho(s) em quarentena
                          </p>
                        )}
                        <button
                          className="delete"
                          onClick={() =>
                            action(async () => {
                              await api("/documents/" + doc.id, "DELETE");
                              await load();
                              setNotice(
                                "Documento removido do índice. Conversas anteriores preservam seus snapshots de evidência.",
                              );
                            })
                          }
                        >
                          Remover documento
                        </button>
                      </article>
                    ))}
                  </div>
                  <div className="import-grid">
                    <form className="import-panel" onSubmit={ingest}>
                      <div className="section-top">
                        <h2>Importar texto</h2>
                        <span className="tag">TXT / MARKDOWN</span>
                      </div>
                      <label>
                        Título
                        <input
                          required
                          maxLength={150}
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                        />
                      </label>
                      <label>
                        Conteúdo
                        <textarea
                          required
                          minLength={20}
                          maxLength={250000}
                          value={text}
                          onChange={(e) => setText(e.target.value)}
                          placeholder="Cole conteúdo público, sintético ou autorizado…"
                        />
                      </label>
                      <label>
                        Origem / proveniência
                        <input
                          value={source}
                          onChange={(e) => setSource(e.target.value)}
                          maxLength={500}
                        />
                      </label>
                      <div className="two">
                        <label>
                          Tamanho do chunk (palavras)
                          <input
                            type="number"
                            min={40}
                            max={500}
                            value={size}
                            onChange={(e) => setSize(+e.target.value)}
                          />
                        </label>
                        <label>
                          Sobreposição (palavras)
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={overlap}
                            onChange={(e) => setOverlap(+e.target.value)}
                          />
                        </label>
                      </div>
                      <label>
                        Representação vetorial
                        <select
                          value={embedding}
                          onChange={(e) => setEmbedding(e.target.value)}
                        >
                          <option value="local">
                            Hashing lexical · offline
                          </option>
                          <option value="ollama">
                            Embeddings semânticos · Ollama
                          </option>
                        </select>
                      </label>
                      <button className="primary" disabled={busy}>
                        Processar e indexar →
                      </button>
                    </form>
                    <section className="import-panel upload">
                      <div className="section-top">
                        <h2>Enviar arquivo</h2>
                        <span className="tag">ATÉ 5 MB</span>
                      </div>
                      <div className="dropzone">
                        <span>⇧</span>
                        <h3>Uma nova fonte de contexto.</h3>
                        <p>
                          PDF com texto, TXT ou Markdown em UTF-8.
                          <br />
                          Máximo de 100 páginas; sem OCR.
                        </p>
                        <label>
                          Selecione um arquivo
                          <input
                            type="file"
                            accept=".pdf,.txt,.md"
                            onChange={(e) =>
                              setFile(e.target.files?.[0] || null)
                            }
                          />
                        </label>
                      </div>
                      <p className="micro">
                        O upload usa os valores de chunk e sobreposição do
                        formulário ao lado, com vetores lexicais locais.
                      </p>
                      <button
                        className="primary"
                        disabled={!file || busy}
                        onClick={() =>
                          action(async () => {
                            const data = new FormData();
                            data.append("file", file!);
                            data.append("chunk_size", String(size));
                            data.append("overlap", String(overlap));
                            await api("/documents/upload", "POST", data);
                            setFile(null);
                            await load();
                            setNotice("Arquivo extraído e indexado.");
                          })
                        }
                      >
                        Enviar e processar →
                      </button>
                      <div className="security-note">
                        <b>Proteção em camadas</b>
                        <p>
                          Trechos com padrões de sobrescrita de instruções são
                          colocados em quarentena. A detecção é heurística e não
                          garante proteção completa.
                        </p>
                      </div>
                    </section>
                  </div>
                </>
              )}
              {page === "history" && (
                <section className="history">
                  <div className="section-top">
                    <h2>Conversation archive</h2>
                    <span className="tag">ÚLTIMAS 100</span>
                  </div>
                  {!history.length && (
                    <div className="empty">
                      <h3>Nenhuma conversa ainda.</h3>
                      <p>
                        Faça uma pergunta para iniciar seu arquivo de
                        evidências.
                      </p>
                    </div>
                  )}
                  {history.map((chat) => (
                    <button
                      key={chat.id}
                      className="history-row"
                      onClick={() => {
                        setCurrent(chat);
                        setCitation(chat.citations[0]);
                        setPage("ask");
                      }}
                    >
                      <span className="history-icon">◷</span>
                      <div>
                        <b>{chat.question}</b>
                        <small>
                          {chat.created
                            ? new Date(chat.created).toLocaleString("pt-BR")
                            : ""}{" "}
                          · {chat.mode}
                        </small>
                      </div>
                      <span>{chat.citations.length} fontes</span>
                      <span>↗</span>
                    </button>
                  ))}
                </section>
              )}
            </>
          )}
          <footer>
            <span>folio. / Knowledge with provenance</span>
            <span>v0.1.0 · Desenvolvido com assistência de IA</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
