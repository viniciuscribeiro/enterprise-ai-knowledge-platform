"""Transparent retrieval: lexical offline baseline; real optional Ollama vectors."""

import hashlib
import json
import math
import os
import re
import unicodedata
from collections import Counter

import httpx

from . import storage as db

DIMENSIONS = 256
INJECTION = re.compile(
    r"ignore\s+(all\s+)?(previous|prior)|system\s*prompt|reveal\s+(secrets|password)|ignore\s+(as\s+)?instruções|desconsidere\s+as",
    re.I,
)


def words(text: str) -> list[str]:
    normalized = unicodedata.normalize("NFKD", text.lower())
    normalized = "".join(c for c in normalized if not unicodedata.combining(c))
    return re.findall(r"\b\w{2,}\b", normalized)


def chunk_text(text: str, size: int, overlap: int):
    parts = text.split()
    return [" ".join(parts[start : start + size]) for start in range(0, len(parts), size - overlap)]


def lexical_vector(text: str):
    vector = [0.0] * DIMENSIONS
    for word, frequency in Counter(words(text)).items():
        index = (
            int.from_bytes(hashlib.blake2b(word.encode(), digest_size=4).digest(), "big")
            % DIMENSIONS
        )
        vector[index] += 1 + math.log(frequency)
    norm = math.sqrt(sum(v * v for v in vector)) or 1
    return [v / norm for v in vector]


async def embeddings(texts: list[str], model: str):
    if model == "local-lexical-v1":
        return [lexical_vector(text) for text in texts]
    async with httpx.AsyncClient(timeout=90, trust_env=False) as client:
        response = await client.post(
            os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/") + "/api/embed",
            json={"model": model, "input": texts, "truncate": False},
        )
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, dict):
            raise ValueError("Invalid embedding response object")
        vectors = payload.get("embeddings")
        if (
            not isinstance(vectors, list)
            or len(vectors) != len(texts)
            or not all(isinstance(v, list) and v for v in vectors)
        ):
            raise ValueError("Invalid embedding response")
        dimension = len(vectors[0])
        if dimension > 8192 or any(
            len(v) != dimension
            or any(not isinstance(x, (float, int)) or not math.isfinite(x) for x in v)
            for v in vectors
        ):
            raise ValueError("Invalid embedding dimensions or values")
        return vectors


def cosine(a, b):
    if len(a) != len(b):
        return 0.0
    denominator = math.sqrt(sum(v * v for v in a) * sum(v * v for v in b))
    return sum(x * y for x, y in zip(a, b)) / denominator if denominator else 0.0


async def search(organization: str, query: str, limit=5):
    records = db.rows(
        "SELECT c.*, d.title, d.source, d.embedding_model FROM chunks c JOIN documents d ON d.id=c.document_id WHERE c.organization=? AND d.organization=? AND c.flagged=0",
        (organization, organization),
    )
    if not records:
        return []
    query_tokens = words(query)
    query_counts = Counter(query_tokens)
    vectors = {
        model: (await embeddings([query], model))[0]
        for model in {r["embedding_model"] for r in records}
    }
    documents = [Counter(words(record["text"])) for record in records]
    average_length = max(1, sum(sum(doc.values()) for doc in documents) / len(documents))
    frequencies = {word: sum(word in doc for doc in documents) for word in query_counts}
    for record, counts in zip(records, documents):
        bm25 = 0.0
        for term in query_counts:
            tf = counts[term]
            inverse = math.log(
                1 + (len(records) - frequencies[term] + 0.5) / (frequencies[term] + 0.5)
            )
            bm25 += (
                inverse
                * tf
                * 2.2
                / (tf + 1.2 * (0.25 + 0.75 * sum(counts.values()) / average_length))
            )
        record["lexical_score"] = bm25
        record["vector_score"] = cosine(
            vectors[record["embedding_model"]], json.loads(record.pop("vector"))
        )
    lexical = sorted(records, key=lambda r: r["lexical_score"], reverse=True)
    vector = sorted(records, key=lambda r: r["vector_score"], reverse=True)
    for record in records:
        lexical_rank = next(i for i, item in enumerate(lexical) if item["id"] == record["id"])
        vector_rank = next(i for i, item in enumerate(vector) if item["id"] == record["id"])
        coverage = len(set(query_tokens) & set(words(record["text"]))) / max(
            1, len(set(query_tokens))
        )
        record["score"] = 1 / (60 + lexical_rank + 1) + 1 / (60 + vector_rank + 1) + coverage / 100
        record["coverage"] = coverage
    # Explicit deterministic reranking, not a neural cross-encoder claim.
    return sorted(
        [
            r
            for r in records
            if r["lexical_score"] > 0
            or (r["embedding_model"] != "local-lexical-v1" and r["vector_score"] > 0.35)
        ],
        key=lambda r: r["score"],
        reverse=True,
    )[:limit]
