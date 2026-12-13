# Reproducible browser integration suite

Status: **executed and passed in GitHub Actions** on commit `0fa195f`. [Successful run](https://github.com/viniciuscribeiro/enterprise-ai-knowledge-platform/actions/runs/49058310170): 30 Python tests, production build, npm audit and all 4 Chromium E2E scenarios passed (two scenarios across desktop/mobile). These browser tests were executed on the CI runner, not locally.

The first run exposed a test selector that expected the toast's exact text without its close-button text. The operation itself succeeded; the assertion now targets the accessible `status` region. The successful rerun verifies synthetic document ingestion, extractive answers with visible source evidence, isolated empty demo sessions and absence of horizontal document overflow. Saved captures: [desktop](screenshots/desktop.png) and [mobile](screenshots/mobile.png). Both were visually inspected; the desktop full-page screenshot preserves the sticky sidebar position after the test scrolled to the question form.

The suite uses a real Chromium browser, compiled frontend and an actual Uvicorn backend. It does not mock backend responses or use paid services. Each repository has its own port and `data/e2e.sqlite3` database. The server is always started by Playwright (`reuseExistingServer: false`) so tests cannot silently reuse a user's running application. Stop another server on the repository's configured port before running.

```bash
python -m pip install -r requirements.lock
cd frontend
npm ci
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

For repositories using `requirements.lock.txt`, use that filename instead. Python must be available on PATH with backend dependencies; alternatively export `E2E_PYTHON` as the absolute path to the virtual environment's interpreter. Windows example: `$env:E2E_PYTHON = (Resolve-Path ..\.venv\Scripts\python.exe).Path` from frontend.

The config enables demonstration mode, clears optional external-model settings and uses loopback only. Data is synthetic. Tests use accessible button/field names and assertions over actual API-backed UI results. CI installs Chromium system dependencies and preserves full-page screenshots from every test (including successful runs), plus failure video/traces and HTML reports, for seven days. Desktop 1280×900 and mobile 390×844 run all scenarios serially; each also asserts no horizontal document overflow. Artifacts may contain the suite's synthetic data only. Reports and test databases are ignored by Git.

`npm run test:e2e -- --list` only discovers tests; it does not execute a browser and must not be described as a passing end-to-end run.

