import json
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse, PlainTextResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from ollama import ResponseError, chat as ollama_chat, list as ollama_list
import uvicorn


# このファイルの場所を基準にすると、どのディレクトリから起動してもパスが安定する。
BASE_DIR = Path(__file__).resolve().parent

# ブラウザへ配信するHTML/CSS/JSをまとめたディレクトリ。
WEB_UI_DIR = BASE_DIR / "web_ui"

# このサーバの役割は、Web UIの配信とOllamaへの中継APIを1つにまとめること。
app = FastAPI()

# /web_ui/... へのアクセスはPythonで処理せず、静的ファイルとしてそのまま返す。
app.mount("/web_ui", StaticFiles(directory=WEB_UI_DIR), name="web_ui")


def get_installed_model_names() -> set[str]:
    # UIで選べるモデルを「コードに固定した一覧」ではなく、現在のOllama環境から作る。
    # モデルの実体はOllama側にあるので、サーバ起動時ではなくAPI呼び出し時に確認する。
    local_models = ollama_list()
    return {model.model for model in local_models.models if model.model}


def ns_to_ms(value: int | None) -> int | None:
    if value is None:
        return None
    return round(value / 1_000_000)


def tokens_per_second(count: int | None, duration_ns: int | None) -> float | None:
    if not count or not duration_ns:
        return None
    return round(count / (duration_ns / 1_000_000_000), 2)


def stream_event(event: dict) -> str:
    return json.dumps(event, ensure_ascii=False) + "\n"


# GET / にアクセスされたとき、この直下の関数がHTTPハンドラとして呼ばれる。
@app.get("/")
def index() -> FileResponse:
    # 役割: ブラウザで最初に開くチャット画面を返す。
    # ルートURLではUIの入口だけを返し、CSS/JSは /web_ui 以下から読み込ませる。
    return FileResponse(
        WEB_UI_DIR / "index.html",
        headers={"Cache-Control": "no-store"},
    )


@app.api_route("/favicon.ico", methods=["GET", "HEAD"])
def favicon() -> FileResponse:
    return FileResponse(WEB_UI_DIR / "our_logo.png")


# GET /api/models は、フロントエンドがモデル選択肢を作るためのAPI。
@app.get("/api/models")
def models() -> list[dict[str, str]]:
    # 役割: ローカルにインストール済みのOllamaモデル名をUI向けのJSONに変換する。
    try:
        installed_names = get_installed_model_names()
    except ConnectionError:
        # Ollama未起動でもUI自体は表示できるよう、モデルなしとして返す。
        return []

    # フロントエンドは name をAPI送信用、label を表示用として扱う。
    return [
        {
            "name": name,
            "label": name,
        }
        for name in sorted(installed_names)
    ]


# POST /api/chat は、ユーザー入力と会話履歴を受け取ってLLMの返答を返すAPI。
@app.post("/api/chat")
def chat(request: dict) -> Response:
    # 役割: ブラウザとOllamaの間に入り、推論結果をストリーミングで中継する。
    # フロントエンドの messages と同じ role/content 形式をOllamaへそのまま渡す。
    model_name = request.get("model", "")
    messages = request.get("messages", [])

    try:
        installed_names = get_installed_model_names()
    except ConnectionError:
        # 推論APIだけを失敗させ、静的UIまで巻き込まないためHTTPエラーで返す。
        return PlainTextResponse(
            "Ollama is not running. Start Ollama and try again.",
            status_code=503,
        )

    if model_name not in installed_names:
        # このサンプルではWebからpullせず、モデル管理はCLI側の教材として残す。
        return PlainTextResponse(
            "This model is not installed. Install it from the console with ollama pull.",
            status_code=400,
        )

    def generate():
        # StreamingResponse に渡す generator が、本文とメトリクスをJSON Linesで流す。
        try:
            for chunk in ollama_chat(
                model=model_name,
                messages=messages,
                stream=True,
                think=False,
                options={
                    "temperature": 0.7,
                    "top_p": 0.9,
                    "num_predict": 1024,
                },
            ):
                # Ollamaのchunkには差分テキストが入るので、空でない部分だけ送る。
                token = chunk["message"]["content"]
                if token:
                    yield stream_event({"type": "token", "text": token})

                if chunk.done:
                    yield stream_event({
                        "type": "done",
                        "metrics": {
                            "prefill_tps": tokens_per_second(
                                chunk.prompt_eval_count,
                                chunk.prompt_eval_duration,
                            ),
                            "decode_tps": tokens_per_second(
                                chunk.eval_count,
                                chunk.eval_duration,
                            ),
                            "generate_tokens": chunk.eval_count,
                            "response_ms": ns_to_ms(chunk.total_duration),
                        },
                    })
        except ResponseError as exc:
            # ストリーム開始後のエラーはHTTPステータスを変えられないため本文に流す。
            yield stream_event({"type": "error", "message": str(exc)})

    # JSON Lines にすると、フロントエンドは本文とメトリクスを分けて逐次処理できる。
    return StreamingResponse(generate(), media_type="application/x-ndjson; charset=utf-8")


if __name__ == "__main__":
    # python ui_server.py でも起動できるようにし、教材として単体実行しやすくする。
    uvicorn.run("ui_server:app", host="127.0.0.1", port=8000, reload=False)
