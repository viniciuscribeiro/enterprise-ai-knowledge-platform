# Architecture / Arquitetura

```mermaid
flowchart LR
  UI[React + TypeScript / folio.] -->|Bearer HTTP| API[FastAPI + request guard]
  API --> AUTH[Hashed sessions / server-derived tenant]
  API --> INGEST[TXT + MD + PDF extraction]
  INGEST --> CHUNKS[Chunk + injection screening]
  CHUNKS --> EMBED{Embedding mode}
  EMBED --> HASH[Deterministic lexical hashing]
  EMBED --> OLLAMA[Configured Ollama embeddings]
  HASH --> DB[(SQLite / tenant scoped)]
  OLLAMA --> DB
  AUTH --> SEARCH[BM25 + cosine + RRF + coverage reranking]
  DB --> SEARCH
  SEARCH --> ANSWER{Answer mode}
  ANSWER --> EXTRACT[Extractive evidence]
  ANSWER --> CHAT[Configured Ollama chat]
  EXTRACT --> UI
  CHAT --> UI
```

`storage.py` owns versioned schema initialization and transactions. `retrieval.py` implements deterministic lexical normalization, vectorization, BM25, cosine, rank fusion and coverage reranking. `main.py` handles tenant-derived access, bounded ingestion, provider responses and conversation snapshots. The initial migration is idempotent schema version 1; future schema changes require explicit migrations.

Every document and chunk carries a server-derived organization ID. Queries filter both document and chunk tenants. Chat history additionally filters the authenticated user. There is no client-controlled organization switching or invitation flow. Isolation is application-level and tested adversarially, not PostgreSQL RLS.

The 100-document quota is checked before embedding and again inside `BEGIN IMMEDIATE` immediately before writing, closing the concurrent-upload race. Embedding calls occur outside the write transaction. Each document stores the embedding-model identifier; search groups queries by model to avoid mixing vector spaces. Changing a model behind the same name requires reindexing.

Text extraction uses a worker thread for PDF parsing. Page and cumulative extracted-text limits reduce ordinary resource usage; they do not isolate hostile parsers. The local-only threat model explicitly excludes accepting arbitrary hostile PDFs on a public endpoint.

Snapshots retain cited text so historical answers remain inspectable after deleting the live index. A future privacy-erasure feature must delete related chat snapshots too. No retention-compliance claim is made.
