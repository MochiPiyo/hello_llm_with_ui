import json
import re
from pathlib import Path
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import FastAPI
from fastapi.responses import FileResponse, PlainTextResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from ollama import ResponseError, chat as ollama_chat, list as ollama_list
import uvicorn


# このファイルの場所を基準にすると、どのディレクトリから起動してもパスが安定する。
BASE_DIR = Path(__file__).resolve().parent

# ブラウザへ配信するHTML/CSS/JSをまとめたディレクトリ。
WEB_UI_DIR = BASE_DIR / "web_ui"

# 会話ログはPythonサーバと同じ階層に置き、授業中にファイルとして中身を確認できるようにする。
CHAT_SESSIONS_DIR = BASE_DIR / "chat_sessions"

# session_id はファイル名に使うので、パストラバーサルを避けるため安全な文字だけ許可する。
SESSION_ID_RE = re.compile(r"^[a-zA-Z0-9_-]+$")

# このサーバの役割は、Web UIの配信とOllamaへの中継APIを1つにまとめること。
app = FastAPI()

# /web_ui/... へのアクセスはPythonで処理せず、静的ファイルとしてそのまま返す。
app.mount("/web_ui", StaticFiles(directory=WEB_UI_DIR), name="web_ui")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def session_path(session_id: str) -> Path:
    # URL由来の値をそのままPathに入れず、許可済みIDだけをファイル名に変換する。
    if not SESSION_ID_RE.fullmatch(session_id):
        raise ValueError("invalid session id")
    return CHAT_SESSIONS_DIR / f"{session_id}.json"


def read_session(session_id: str) -> dict | None:
    # 不正IDと存在しないIDはどちらも「見つからない」として扱い、API側で404にする。
    try:
        path = session_path(session_id)
    except ValueError:
        return None
    if not path.exists():
        return None

    return json.loads(path.read_text(encoding="utf-8"))


def write_session(session: dict) -> None:
    # ディレクトリは初回保存時にも作る。手動で消されても次の保存で復旧できる。
    CHAT_SESSIONS_DIR.mkdir(exist_ok=True)
    session_path(session["id"]).write_text(
        json.dumps(session, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def session_title(messages: list[dict]) -> str:
    # サイドバー表示用タイトルは、最初のユーザー発話から短く作る。
    for message in messages:
        if message.get("role") == "user":
            content = str(message.get("content", "")).strip()
            if content:
                return content[:32]

    return "New chat"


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
    # 役割: ブラウザタブやブックマークに表示するアイコンを返す。
    # ブラウザはfaviconにHEADを投げることがあるので、GET/HEADの両方で同じ画像を返す。
    return FileResponse(WEB_UI_DIR / "our_logo.png")


# GET /api/sessions は、左サイドバーに表示する保存済み会話一覧を返すAPI。
@app.get("/api/sessions")
def sessions() -> list[dict[str, str]]:
    # 役割: 保存済み会話を新しい順に並べ、クリック可能な一覧としてUIに渡す。
    # 一覧では本文を返さず、サイドバー描画に必要な軽いメタデータだけ返す。
    CHAT_SESSIONS_DIR.mkdir(exist_ok=True)
    items = []

    for path in CHAT_SESSIONS_DIR.glob("*.json"):
        try:
            session = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            # 編集途中などで壊れたJSONがあっても、一覧API全体は落とさない。
            continue

        items.append({
            "id": session["id"],
            "title": session.get("title", "New chat"),
            "updated_at": session.get("updated_at", ""),
        })

    return sorted(items, key=lambda item: item["updated_at"], reverse=True)


# GET /api/sessions/{session_id} は、保存済み会話を開くためのAPI。
@app.get("/api/sessions/{session_id}")
def get_session(session_id: str) -> Response:
    # 役割: 左サイドバーで選ばれた会話の本文を返し、ブラウザ側のmessagesを復元させる。
    # 会話を開くときだけ本文を含む完全なセッションJSONを返す。
    session = read_session(session_id)
    if session is None:
        return PlainTextResponse("Session not found.", status_code=404)

    return Response(
        json.dumps(session, ensure_ascii=False),
        media_type="application/json; charset=utf-8",
    )


# POST /api/sessions は、現在の会話状態をファイルに保存するAPI。
@app.post("/api/sessions")
def save_session(request: dict) -> dict[str, str]:
    # 役割: 生成完了・停止・再生成・継続生成の結果を、次回起動後も読める形で永続化する。
    messages = request.get("messages", [])
    requested_id = request.get("id")
    # 既存IDが来たら上書き保存し、不正IDやIDなしなら新しいセッションとして保存する。
    session_id = requested_id if requested_id and SESSION_ID_RE.fullmatch(requested_id) else uuid4().hex
    existing = read_session(session_id)

    session = {
        "id": session_id,
        # タイトルは明示指定を優先し、既存タイトルがある場合は勝手に変えない。
        "title": request.get("title") or (existing or {}).get("title") or session_title(messages),
        "created_at": (existing or {}).get("created_at") or now_iso(),
        "updated_at": now_iso(),
        "messages": messages,
    }
    write_session(session)
    return {
        "id": session["id"],
        "title": session["title"],
        "updated_at": session["updated_at"],
    }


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


# このファイルを直接実行したときだけ開発用サーバを起動する。
# import ui_server された場合は app だけを提供し、勝手にサーバを起動しない。
if __name__ == "__main__":
    uvicorn.run("ui_server:app", host="127.0.0.1", port=8000, reload=False)
