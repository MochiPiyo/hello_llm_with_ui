from typing import Literal
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse, PlainTextResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from httpx import ConnectError
from ollama import ResponseError, chat as ollama_chat, list as ollama_list, pull as ollama_pull
import uvicorn


ModelName = Literal["tinyllama", "arrowmint"]


MODELS = {
    "tinyllama": {
        "label": "TinyLlama 1.1B",
        "ollama_model": "tinyllama",
    },
    "arrowmint": {
        "label": "ArrowMint Gemma3 4B",
        "ollama_model": "hf.co/mmnga/ArrowMint-Gemma3-4B-YUKI-v0.1-gguf:ArrowMint-Gemma3-4B-YUKI-v0.1-Q4_K_M.gguf",
    },
}


BASE_DIR = Path(__file__).resolve().parent
WEB_UI_DIR = BASE_DIR / "web_ui"

app = FastAPI()
app.mount("/web_ui", StaticFiles(directory=WEB_UI_DIR), name="web_ui")

pulled_models: set[str] = set()


def ensure_model(ollama_model: str) -> None:
    if ollama_model in pulled_models:
        return

    local_models = ollama_list()
    names = {model.model for model in local_models.models}

    if ollama_model not in names and f"{ollama_model}:latest" not in names:
        ollama_pull(ollama_model)

    pulled_models.add(ollama_model)


@app.get("/")
def index() -> FileResponse:
    return FileResponse(WEB_UI_DIR / "index.html")


@app.get("/api/models")
def models() -> list[dict[str, str]]:
    return [
        {"name": name, "label": config["label"]}
        for name, config in MODELS.items()
    ]


@app.post("/api/chat")
def chat(request: dict) -> Response:
    model_name = request.get("model", "tinyllama")
    messages = request.get("messages", [])

    if model_name not in MODELS:
        model_name = "tinyllama"

    ollama_model = MODELS[model_name]["ollama_model"]

    try:
        ensure_model(ollama_model)
    except ConnectError:
        return PlainTextResponse(
            "Ollama is not running. Start Ollama and try again.",
            status_code=503,
        )
    except ResponseError as exc:
        return PlainTextResponse(str(exc), status_code=502)

    def generate():
        for chunk in ollama_chat(
            model=ollama_model,
            messages=messages,
            stream=True,
            options={
                "temperature": 0.7,
                "top_p": 0.9,
                "num_predict": 256,
            },
        ):
            token = chunk["message"]["content"]
            if token:
                yield token

    return StreamingResponse(generate(), media_type="text/plain; charset=utf-8")


if __name__ == "__main__":
    uvicorn.run("ui_server:app", host="127.0.0.1", port=8000, reload=False)
