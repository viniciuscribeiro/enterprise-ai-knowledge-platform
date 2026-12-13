# Validation evidence / Evidências de validação

Environment: Windows, Python 3.12.10, Node 26.13.1. Raw data is recorded in this directory.

- `test-results.txt`: authentication, password hashing, tenant isolation across listing/search/deletion/history, citations, abstention, injection quarantine, cascade deletion, chunk overlap, file validation, quotas, malformed providers and seven HTTP boundary scenarios.
- `evaluation.json`: six labeled synthetic questions, three synthetic documents, recall@1 and expected-span rate. Thirty in-process searches provide local latency statistics. No claim of semantic retrieval or generated-answer accuracy is derived from this lexical benchmark.
- TypeScript check and Vite build passed. npm audit initially reported zero known vulnerabilities; this is a time-specific observation.
- Browser review is recorded separately by the coordinating agent. A successful build is not used as browser evidence.

Review fixes: punctuation-only corpus division-by-zero; invalid embedding shapes/types/nonfinite values; missing or non-string generated content; concurrent document-quota bypass; PDF extraction moved off event loop; bounded accumulated PDF text; distinct document title. Provider failures now produce explicit 502 responses without leaking provider internals.

Not validated: real Ollama inference, Docker runtime, large-corpus scaling, shared-organization roles, neural reranking, arbitrary hostile PDF safety or generated-citation faithfulness. Authentication and tenant tests do not substitute for a production security assessment. Prompt-injection screening remains heuristic.
