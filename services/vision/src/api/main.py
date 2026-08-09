from fastapi import FastAPI

app = FastAPI(title="Hair Progress Tracker - Vision Service")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
