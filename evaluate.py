"""Reproducible retrieval evaluation on six labeled synthetic questions."""

import json
import platform
import statistics
import tempfile
import time
from pathlib import Path

from fastapi.testclient import TestClient

from backend import storage
from backend.main import app

CASES = [
    (
        "Qual a antecedência mínima para solicitar férias?",
        "Política de férias",
        "30 dias",
    ),
    ("Qual o período padrão de férias?", "Política de férias", "30 dias"),
    ("Por quanto tempo os backups são retidos?", "Segurança da informação", "90 dias"),
    ("Qual prazo para reportar incidentes?", "Segurança da informação", "24 horas"),
    ("Qual o limite de reembolso de despesas por dia?", "Reembolso", "500 reais"),
    ("Qual prazo para solicitar reembolso após retorno?", "Reembolso", "15 dias"),
]


def main():
    with tempfile.TemporaryDirectory() as folder:
        storage.DB_PATH = str(Path(folder) / "evaluation.sqlite3")
        with TestClient(app) as client:
            token = client.post("/auth/demo").json()["token"]
            client.headers["Authorization"] = "Bearer " + token
            assert client.post("/demo/seed").status_code == 200
            details, latencies = [], []
            for question, title, expected in CASES:
                result = client.post("/chat", json={"question": question, "limit": 1}).json()
                hit = bool(
                    result["citations"] and result["citations"][0]["title"].startswith(title)
                )
                details.append(
                    {
                        "question": question,
                        "expected_document": title,
                        "top1_correct": hit,
                        "expected_span_present": expected in result["answer"],
                    }
                )
            for _ in range(30):
                started = time.perf_counter()
                response = client.post(
                    "/search", json={"question": "Qual prazo para solicitar férias?"}
                )
                assert response.status_code == 200
                latencies.append((time.perf_counter() - started) * 1000)
            report = {
                "dataset": "aurora-v1 synthetic; 3 documents, 6 labeled questions; lexical offline mode",
                "scope": "In-process TestClient + SQLite; no semantic model or generated-answer quality measurement",
                "python": platform.python_version(),
                "retrieval_recall_at_1": sum(d["top1_correct"] for d in details) / len(details),
                "expected_span_rate": sum(d["expected_span_present"] for d in details)
                / len(details),
                "questions": details,
                "performance": {
                    "requests": len(latencies),
                    "median_ms": round(statistics.median(latencies), 3),
                    "p95_ms": round(sorted(latencies)[28], 3),
                    "throughput_requests_per_second": round(1000 / statistics.mean(latencies), 3),
                },
            }
    Path("docs/evaluation.json").write_text(
        json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
