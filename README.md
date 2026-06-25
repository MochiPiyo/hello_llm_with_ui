# hello llm with UI
2026_6_25



## Web UI

Web UI は `llama-cpp-python` を直接使わず、Ollama を経由して推論する。
そのため、先に Ollama 本体をインストールして起動しておく。

https://ollama.com/download

Ollama が使える状態か確認する。

```
ollama --version
```

必要なら先に軽量モデルを取得しておく。

```
ollama pull tinyllama
```

ArrowMint は Web UI で選んだときに `ui_server.py` が Hugging Face の
GGUF 参照から取得する。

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

モデルはどちらかを4bit量子化で使用できる。CPUで実行。
- tinyllama 1B
- arrwmint 4B

前者は小型だし、やや古いので回答はおかしいが、ファイルサイズともに軽いので採用した。tinyllamaで軽く遊んだらarrwmintでも同じことを試すとおもしろい。後者はGemma3ベースのVtuberを想定した日本語追加学習モデルで、かなりまともな回答が返ってくる。

モデルの動作速度であるtoken per secondを比較してみるとよい。一般に、モデルが大きいほど速度は低下するが、実際は、CPUでの行列計算の最適化の程度、メモリの帯域幅、モデルアーキテクチャなどに大きく左右される。


## 実行方法
⚠️Windowsではpythonを3.11にしないとllama-cppのビルドで詰まる。uvで3.11を使ったことがないなら、.python-versionに書かれている数字を変える。

このプロジェクトのルートに行って
```
uv run tinyllama.py
```
or
```
uv run arrwmint.py
```

するとモデルのダウンロードが始まる。

モデルのダウンロードが終わると、コンソール出力が沢山出た後に、LLMとの対話ができるようになるので、「You:」のあとに続いて入力する。やめるときはctrl+Cで止めることができる。
