# hello llm with UI
2026_6_25

ローカルLLMをチャットUIから利用するサンプルを通じて、LLM推論 -> APIサーバー -> ChatUIへの接続を理解するためのリポジトリです。

## Web UI

Web UI は `llama-cpp-python` を直接使わず、Ollama を経由して推論する。
そのため、先に Ollama 本体をインストールして起動しておく。

https://ollama.com/download

### Ollama のインストール

macOS は公式サイトからアプリをダウンロードして入れるのが分かりやすい。
ターミナルで入れる場合は次を実行する。

```
curl -fsSL https://ollama.com/install.sh | sh
```

Windows は PowerShell で次を実行する。

```
irm https://ollama.com/install.ps1 | iex
```

Linux はターミナルで次を実行する。

```
curl -fsSL https://ollama.com/install.sh | sh
```

Ollama が使える状態か確認する。

```
ollama --version
```

Web UI には、Ollama にインストール済みのモデルだけが表示される。
モデルのダウンロードはコンソールから手動で行う。

```
ollama pull tinyllama
ollama pull qwen3.5:2b
ollama pull qwen3.5:9b
ollama pull gpt-oss:20b
ollama pull hf.co/mmnga-o/llm-jp-4-8b-instruct-gguf:Q4_K_M
```

インストール済みモデルを確認する。

```
ollama list
```

不要になったモデルは削除できる。

```
ollama rm tinyllama
ollama rm qwen3.5:2b
```

モデル一覧は `/api/models` から取得する。`ui_server.py` は `ollama list`
の結果をそのまま返すため、上の例以外のモデルでもOllamaに入っていれば選択できる。

会話ログは `chat_sessions/` にJSON形式で保存される。Web UI の左サイドバーから
保存済みの会話を開ける。

コンソールではなくブラウザで対話したい場合は、次を実行する。

```
uv run ui_server.py
```

起動したらブラウザで http://127.0.0.1:8000 を開く。

Web UI のファイルは次のように分けてある。

- `ui_server.py`: FastAPI によるAPIサーバ。Ollama にリクエストを送り、ストリーミング結果をブラウザへ返す。
- `web_ui/index.html`: 画面の構造。
- `web_ui/style.css`: 見た目。
- `web_ui/app.js`: メッセージ送信、ストリーミング受信、画面更新。



# レガシー単体動作
追記：windowsだとllama.cppのビルドが走るので時間がかかります。ビルドツールも必要。

レガシー単体動作では、TinyLlama を4bit量子化で使用できる。CPUで実行。
- tinyllama 1B

TinyLlama は小型だし、やや古いので回答はおかしいが、ファイルサイズともに軽いので採用した。

モデルの動作速度であるtoken per secondを比較してみるとよい。一般に、モデルが大きいほど速度は低下するが、実際は、CPUでの行列計算の最適化の程度、メモリの帯域幅、モデルアーキテクチャなどに大きく左右される。


## 実行方法
⚠️Windowsではpythonを3.11にしないとllama-cppのビルドで詰まる。uvで3.11を使ったことがないなら、.python-versionに書かれている数字を変える。

このプロジェクトのルートに行って
```
uv run tinyllama.py
```

するとモデルのダウンロードが始まる。

モデルのダウンロードが終わると、コンソール出力が沢山出た後に、LLMとの対話ができるようになるので、「You:」のあとに続いて入力する。やめるときはctrl+Cで止めることができる。
