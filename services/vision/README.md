# Vision Service

Hair Progress Tracker のAI解析ワーカー。FastAPI + OpenCV / PyTorch / MediaPipe / Pillow を使用する（PHASE 0時点ではFastAPIのhealth checkのみ実装）。

## セットアップ

```bash
cd services/vision
uv sync
```

## 起動（開発）

```bash
cd services/vision
uv run uvicorn src.api.main:app --reload --port 8001
```

## Health check

```bash
curl http://localhost:8001/health
```

Note: ポート8001はPHASE 0時点の開発用デフォルトであり、`docs/implementation-handoff.md` §9では固定値として定義されていない。
