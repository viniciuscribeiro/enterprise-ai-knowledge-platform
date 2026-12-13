import asyncio

from fastapi import HTTPException

from backend import main, storage


def test_document_quota_is_atomic(tmp_path, monkeypatch):
    monkeypatch.setattr(storage, "DB_PATH", str(tmp_path / "quota.sqlite3"))
    storage.initialize()
    current = {"id": "user", "organization": "tenant"}
    with storage.connect() as connection:
        for i in range(99):
            connection.execute(
                "INSERT INTO documents VALUES(?,?,?,?,?,?,?,?,?)",
                (
                    str(i),
                    "tenant",
                    "user",
                    "Seed",
                    "synthetic:test",
                    main.now(),
                    30,
                    120,
                    "local-lexical-v1",
                ),
            )

    async def delayed(texts, model):
        await asyncio.sleep(0.05)
        return [[1.0] for _ in texts]

    monkeypatch.setattr(main, "embeddings", delayed)

    async def requests():
        body = main.TextDocument(
            title="Concurrent", text="This is a synthetic document for quota testing."
        )
        return await asyncio.gather(
            main.ingest(body, current),
            main.ingest(body, current),
            return_exceptions=True,
        )

    results = asyncio.run(requests())
    assert sum(isinstance(result, dict) for result in results) == 1
    assert (
        sum(isinstance(result, HTTPException) and result.status_code == 429 for result in results)
        == 1
    )
    assert storage.rows("SELECT COUNT(*) AS n FROM documents")[0]["n"] == 100
