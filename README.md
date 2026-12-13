# folio. — Enterprise AI Knowledge Platform

![folio.](docs/portfolio-banner.svg)

[English](README.en.md) · [Arquitetura](docs/architecture.md) · [Evidências](docs/validation.md) · [Avaliação reproduzível](docs/evaluation.json)

Uma plataforma local de inteligência documental com respostas rastreáveis e isolamento por organização. Projeto independente de engenharia de Vinícius Cordeiro Ribeiro, desenvolvido com assistência de IA. “Enterprise” descreve o domínio explorado, não uma certificação de prontidão empresarial.

## Funcionalidades implementadas

- Cadastro/login local com PBKDF2, sessões expirantes e tenant gerado exclusivamente pelo servidor.
- Upload de PDF com texto, TXT e Markdown UTF-8, com limites de tamanho, páginas e texto extraído.
- Importação de texto com proveniência, chunking e sobreposição configuráveis.
- Vetores lexicais locais reproduzíveis ou embeddings semânticos reais via API Ollama configurada.
- BM25, similaridade vetorial, fusão RRF e reranking determinístico por cobertura dos termos.
- Chat extrativo sem LLM ou geração real via Ollama, referências clicáveis e painel com trechos usados.
- Histórico de conversas e fontes, biblioteca, exclusão de documentos, métricas de latência e quarentena de trechos suspeitos.
- Dados sintéticos e avaliação executável; interface folio. responsiva com temas claro/escuro.

**O modo offline não é um modelo semântico.** Ele usa hashing lexical de 256 dimensões mais BM25. A resposta extrativa mostra os trechos recuperados e é identificada como demonstração. A opção semântica exige um modelo de embeddings Ollama; geração exige um modelo de chat. Indisponibilidade do provedor resulta em erro explícito.

## Instalação reproduzível

Requisitos: Python 3.12 e Node.js 24+ compatível com Vite 8. Testado no Windows com Python 3.12.10 e Node 26.13.1.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.lock
cd frontend
npm ci
npm run build
cd ..
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8102
```

Abra **http://127.0.0.1:8102**. A API serve a interface compilada na mesma origem; OpenAPI em **http://127.0.0.1:8102/docs**. Linux/macOS: substitua `py -3.12` por `python3` e `.venv\Scripts\python.exe` por `.venv/bin/python`.

Para desenvolvimento, execute `npm run dev` em `frontend/`; Vite escuta em **5102** e encaminha a API. Banco criado automaticamente em `data/knowledge.sqlite3`. `.env.example` lista configurações; as variáveis devem ser exportadas no ambiente, pois `.env` não é carregado automaticamente.

```sh
docker compose up --build
```

Compose usa uma porta somente no loopback. **Docker não foi executado nesta entrega**, pois não está instalado no ambiente de validação.

## Demonstração

1. Clique em **Explorar demonstração** para obter uma organização isolada.
2. Carregue o acervo sintético de três políticas da empresa fictícia Aurora.
3. Pergunte “Qual é a antecedência mínima para solicitar férias?”.
4. Abra a referência e compare a resposta com o trecho original.
5. Importe texto ou arquivo na Biblioteca e experimente chunking diferente.
6. Crie uma conta local para voltar ao mesmo acervo; a sessão demo é descartável e expira em oito horas.

Documentos de demo permanecem no banco local após a sessão expirar; não existe limpeza automática de contas demo. Não envie documentos privados para demonstrações públicas.

### Ollama opcional

```powershell
$env:OLLAMA_BASE_URL = 'http://127.0.0.1:11434'
$env:OLLAMA_EMBED_MODEL = 'nomic-embed-text'
$env:OLLAMA_MODEL = 'llama3.2'
```

Instale Ollama e obtenha modelos compatíveis separadamente, verificando suas licenças. Selecione embeddings Ollama ao importar texto; selecione geração Ollama ao perguntar. Os modelos não são distribuídos. A integração HTTP foi validada com contratos controlados; **inferência real Ollama não foi executada nesta entrega**. Não misture nomes de modelos em um mesmo índice sem reindexar documentos quando o modelo for alterado.

## Segurança, isolamento e limites

O tenant vem da sessão autenticada; não é aceito do cliente. Todas as operações de documentos, chunks e conversas filtram a organização; o histórico também filtra o usuário. Tokens são armazenados por hash e expiram em oito horas. Cada cadastro cria uma organização separada; convites, organizações compartilhadas, papéis RBAC, SSO e administração empresarial não estão implementados.

Corpo HTTP limitado antes do parser, hosts permitidos, queries parametrizadas, senha com salt individual e logs estruturados sem conteúdo/credenciais. Limites locais: 100 documentos por organização, 5 MB por arquivo, 100 páginas PDF, 250.000 caracteres e 1.000 chunks por importação. A quota é revalidada dentro de uma transação de escrita para evitar corrida entre uploads.

A quarentena detecta padrões conhecidos de prompt injection e o prompt de geração delimita fontes como dados não confiáveis. **É uma defesa heurística, não uma garantia de prevenção**. Respostas geradas não têm verificação automática de fidelidade ou citações. O sistema não executa ferramentas baseadas no conteúdo recuperado.

PDFs são analisados fora do event loop, mas o parser **não está em sandbox**; limites não eliminam risco de arquivos hostis. Use somente documentos autorizados/confiáveis nesta demonstração local; não exponha uploads à internet. PDFs digitalizados precisam de OCR externo, não incluído. Exclusão remove o índice; conversas anteriores preservam snapshots de evidência — não é apagamento completo para fins regulatórios.

Busca percorre chunks do tenant em memória. Não há pgvector, PostgreSQL, índice ANN, cross-encoder neural, avaliação humana de respostas ou garantia de escala empresarial. SQL/WAL foi escolhido para reprodução sem serviços externos. Docker e inferência real permanecem pendentes de validação.

## Testes e avaliação

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe evaluate.py
cd frontend
npm run build
npm audit
```

`docs/evaluation.json` registra seis perguntas rotuladas sobre três documentos sintéticos, recall@1 e presença do trecho esperado. Este conjunto pequeno é um teste de regressão, **não prova de precisão geral de RAG**. O benchmark faz 30 buscas com TestClient e SQLite; não representa capacidade de produção. Resultados completos e limitações em [validação](docs/validation.md).

## Licença e referências

Código e dados sintéticos MIT, conforme [LICENSE](LICENSE). Dependências e pesos opcionais mantêm suas licenças. Nenhum documento de cliente, institucional ou confidencial foi usado. Google Fonts opcionais: DM Sans e DM Serif Display (SIL OFL), com fallback local. GitHub Pages hospeda apenas a apresentação técnica, não uma API.

Referências: [FastAPI](https://fastapi.tiangolo.com/tutorial/), [Ollama embeddings](https://docs.ollama.com/api/embed), [Ollama chat](https://docs.ollama.com/api/chat), [Vite](https://vite.dev/guide/).


## Demonstração visual / Visual demonstration

![Recorded local API results, rendered offline](docs/site/demo.gif)

Visualização offline de chamadas reais à API local, não captura de tela nem backend público. / Offline rendering of recorded local API calls, not a frontend screenshot or hosted backend. See [coordinator review](docs/coordinator-review.md).
