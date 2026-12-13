# folio. — Enterprise AI Knowledge Platform

![folio.](docs/portfolio-banner.svg)

[Português](README.md) · [Architecture](docs/architecture.md) · [Evaluation](docs/evaluation.json)

An independent AI-assisted engineering portfolio project by Vinícius Cordeiro Ribeiro. A local document intelligence platform with tenant-scoped retrieval, visible evidence and reproducible evaluation. “Enterprise” names the problem domain, not production certification.

## Implemented

Local registration/login, salted PBKDF2 passwords and expiring hashed sessions; server-derived tenant isolation; TXT/Markdown/PDF text extraction; configurable chunking; document provenance; local lexical vectors or optional real Ollama semantic embeddings; BM25/vector RRF fusion; deterministic term-coverage reranking; extractive or Ollama-generated answers; source excerpts; conversation history; suspect-chunk quarantine; responsive light/dark interface.

**Offline retrieval is lexical hashing, not semantic embeddings.** Extractive answers quote retrieved chunks and are labeled as demonstrations. Ollama requests are real and fail explicitly when unavailable. Real model inference was not run in this delivery; controlled provider contracts were tested.

## Run

Python 3.12 and compatible Node.js 24+ are required. Tested on Windows with Python 3.12.10 and Node 26.13.1.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.lock
cd frontend
npm ci
npm run build
cd ..
.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8102
```

Windows: use `py -3.12` and `.venv\Scripts\python.exe`. Open **http://127.0.0.1:8102**, enter the demo and seed the synthetic Aurora corpus. Ask about vacation notice, reimbursement limits or backup retention, then inspect citations. Create a local account to return to the same workspace. OpenAPI: `/docs`. Frontend dev server: `npm run dev`, port 5102.

`docker compose up --build` is provided but untested because Docker was unavailable. `.env.example` documents variables; `.env` is not loaded automatically. Set `OLLAMA_BASE_URL`, `OLLAMA_MODEL` and `OLLAMA_EMBED_MODEL` in the server environment to use separately installed local models. Review model licenses before downloading; no weights are bundled.

## Reproduce evaluation

```sh
.venv/bin/python -m pytest -q
.venv/bin/python evaluate.py
```

Six labeled questions over three synthetic documents measure recall@1 and expected-span presence. Thirty local TestClient searches measure latency/throughput. [Raw results](docs/evaluation.json) and [test output](docs/test-results.txt) are included. This tiny regression dataset does not establish general retrieval accuracy, model quality or production capacity.

## Boundaries

SQLite/WAL and application-enforced tenant filters, not PostgreSQL/pgvector or database row-level security. Every registration creates a separate organization; shared-org membership, RBAC, SSO and enterprise administration are not implemented. Search scans tenant chunks in memory, with no ANN index or neural cross-encoder.

Limits: 100 documents per tenant, 5 MB/file, 100 PDF pages, 250,000 extracted characters and 1,000 chunks per import. Quotas are checked inside a write transaction. PDF parsing runs off the event loop but is **not sandboxed**; only use authorized/trusted documents in this local demonstrator. Scanned PDFs require external OCR. Deleting a document removes indexed chunks, while old chat evidence snapshots remain.

Injection screening is heuristic and cannot guarantee protection. Generated answer citation faithfulness is not automatically verified. No tools execute document instructions. Sessions expire after eight hours; demo accounts and data are not automatically purged. Do not expose this demo service to the internet. HTTP guards limit bodies/hosts and logs avoid content/secrets.

MIT code/synthetic data; dependency and optional-model licenses remain separate. Optional Google Fonts use SIL OFL and local fallbacks. No confidential/private source data, paid service or commercial-result claims. The public static showcase is documentation, not a hosted backend.


## Demonstração visual / Visual demonstration

![Recorded local API results, rendered offline](docs/site/demo.gif)

Visualização offline de chamadas reais à API local, não captura de tela nem backend público. / Offline rendering of recorded local API calls, not a frontend screenshot or hosted backend. See [coordinator review](docs/coordinator-review.md).
