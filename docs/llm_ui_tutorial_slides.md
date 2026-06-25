---
marp: true
paginate: true
size: 16:9
---

<style>
:root {
  --ink: #172015;
  --muted: #5f6a5c;
  --paper: #f7f8f5;
  --panel: #ffffff;
  --line: #dce5d8;
  --green: #2f9e2c;
  --soft-green: #9fc999;
  --yellow: #ffda71;
}
section {
  background: var(--paper);
  color: var(--ink);
  font-family: "Aptos", "Helvetica Neue", "Yu Gothic", sans-serif;
  padding: 48px 68px;
}
section::after {
  color: #7d8979;
  font-size: 15px;
}
h1, h2, h3, p {
  letter-spacing: 0;
}
h1 {
  font-size: 54px;
  line-height: 1.08;
  margin: 0 0 22px;
}
h2 {
  font-size: 36px;
  line-height: 1.16;
  margin: 0 0 24px;
}
h3 {
  color: var(--green);
  font-size: 22px;
  margin: 0 0 10px;
}
p, li {
  font-size: 21px;
  line-height: 1.46;
}
strong {
  color: var(--green);
}
code {
  background: #eef3ec;
  border: 1px solid #d3dfcf;
  border-radius: 7px;
  color: var(--ink);
  font-size: .88em;
  padding: 1px 6px;
}
.title-slide {
  background:
    radial-gradient(circle at 86% 12%, rgba(159, 201, 153, .55), transparent 18%),
    linear-gradient(135deg, #f7f8f5 0%, #f7f8f5 58%, #e6efe3 58%, #e6efe3 100%);
}
.title-grid {
  display: grid;
  grid-template-columns: 1fr 220px;
  gap: 36px;
  align-items: center;
  min-height: 560px;
}
.lead {
  color: var(--muted);
  font-size: 27px;
  line-height: 1.42;
  max-width: 840px;
}
.tag {
  background: #e7f0e3;
  border: 1px solid #cbdcc5;
  border-radius: 999px;
  display: inline-block;
  font-size: 17px;
  font-weight: 700;
  margin-top: 18px;
  padding: 8px 15px;
}
.question {
  border-left: 7px solid var(--green);
  color: var(--muted);
  font-size: 22px;
  margin-top: 28px;
  padding-left: 18px;
}
.flow {
  display: grid;
  grid-template-columns: 1fr 52px 1fr 52px 1fr;
  gap: 12px;
  margin-top: 20px;
}
.arrow {
  align-self: center;
  color: var(--green);
  font-size: 36px;
  font-weight: 900;
  text-align: center;
}
.panel {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 20px;
  box-shadow: 0 18px 40px rgba(23, 32, 21, .08);
  padding: 22px;
}
.panel p {
  font-size: 18px;
  margin: 0;
}
.label {
  color: var(--green);
  display: block;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: .08em;
  margin-bottom: 8px;
  text-transform: uppercase;
}
.box {
  background: #f6f8f4;
  border: 1px solid var(--line);
  border-radius: 13px;
  font-size: 16px;
  line-height: 1.38;
  margin-top: 10px;
  padding: 11px 12px;
}
.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 28px;
}
.stack {
  display: grid;
  gap: 14px;
}
.step {
  background: #fff;
  border: 1px solid var(--line);
  border-left: 7px solid var(--green);
  border-radius: 16px;
  box-shadow: 0 12px 28px rgba(23, 32, 21, .06);
  font-size: 18px;
  line-height: 1.42;
  padding: 14px 17px;
}
.step b {
  color: var(--green);
}
.math-card {
  background: #ffffff;
  border: 1px solid var(--line);
  border-radius: 20px;
  box-shadow: 0 14px 30px rgba(23, 32, 21, .07);
  color: var(--ink);
  font-size: 21px;
  line-height: 1.58;
  padding: 24px;
}
.io-card {
  background: #ffffff;
  border: 1px solid var(--line);
  border-radius: 20px;
  box-shadow: 0 14px 30px rgba(23, 32, 21, .07);
  color: var(--ink);
  padding: 22px;
}
.io-row {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 16px;
  padding: 13px 0;
}
.io-row:first-child {
  padding-top: 0;
}
.io-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.io-row b {
  color: var(--green);
  font-size: 15px;
}
.io-row span {
  font-size: 19px;
  line-height: 1.35;
}
.io-row small {
  color: var(--muted);
  display: block;
  font-size: 14px;
  line-height: 1.35;
  margin-top: 3px;
}
.callout {
  background: #f3f7f1;
  border: 1px solid #d5e2d0;
  border-radius: 16px;
  font-size: 18px;
  line-height: 1.42;
  margin-top: 18px;
  padding: 15px 18px;
}
.concept-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}
.concept {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 16px;
  box-shadow: 0 12px 28px rgba(23, 32, 21, .06);
  padding: 18px;
}
.concept b {
  color: var(--green);
  display: block;
  font-size: 19px;
  margin-bottom: 8px;
}
.concept span {
  color: var(--muted);
  display: block;
  font-size: 17px;
  line-height: 1.4;
}
.subtle {
  color: var(--muted);
  font-size: 18px;
}
.big-message {
  color: var(--ink);
  font-size: 28px;
  font-weight: 700;
  line-height: 1.32;
  margin: 0 0 24px;
}
.question-title {
  color: var(--green);
  font-size: 18px;
  font-weight: 800;
  letter-spacing: .08em;
  margin-bottom: 10px;
  text-transform: uppercase;
}
.note {
  color: var(--muted);
  font-size: 17px;
  line-height: 1.42;
  margin-top: 14px;
}
.repo-link {
  background: #f3f7f1;
  border: 1px solid #cbdcc5;
  border-left: 6px solid var(--green);
  border-radius: 14px;
  color: var(--muted);
  font-size: 16px;
  font-weight: 500;
  line-height: 1.4;
  margin-top: 16px;
  padding: 12px 14px;
}
.repo-link b {
  color: var(--green);
  font-size: 15px;
  font-weight: 800;
  margin-right: 8px;
}
.headline {
  color: var(--ink);
  font-size: 29px;
  font-weight: 800;
  line-height: 1.26;
  margin: 0 0 18px;
}
.caption {
  color: var(--muted);
  font-size: 17px;
  line-height: 1.42;
}
.rail {
  background: #ffffff;
  border: 1px solid var(--line);
  border-radius: 20px;
  box-shadow: 0 18px 40px rgba(23, 32, 21, .08);
  padding: 18px;
}
.rail-title {
  color: var(--green);
  font-size: 18px;
  font-weight: 800;
  margin-bottom: 10px;
}
.mini-flow {
  display: grid;
  grid-template-columns: 1fr 40px 1fr 40px 1fr;
  gap: 10px;
  margin-top: 16px;
}
.mini-flow .panel {
  min-height: 120px;
}
.return-arrow {
  color: var(--green);
  font-size: 18px;
  font-weight: 800;
  margin-top: 14px;
  text-align: center;
}
.split-wide {
  display: grid;
  grid-template-columns: .92fr 1.08fr;
  gap: 24px;
}
.loop {
  display: grid;
  gap: 10px;
}
.loop-item {
  background: #ffffff;
  border: 1px solid var(--line);
  border-radius: 16px;
  box-shadow: 0 10px 24px rgba(23, 32, 21, .06);
  padding: 12px 15px;
}
.loop-item b {
  color: var(--green);
  display: block;
  font-size: 18px;
  margin-bottom: 4px;
}
.loop-item span {
  color: var(--muted);
  display: block;
  font-size: 16px;
  line-height: 1.38;
}
.inference-flow {
  background: #ffffff;
  border: 1px solid var(--line);
  border-radius: 22px;
  box-shadow: 0 16px 34px rgba(23, 32, 21, .08);
  color: var(--ink);
  padding: 18px 20px;
}
.flow-step {
  align-items: start;
  display: grid;
  grid-template-columns: 34px 1fr;
  gap: 12px;
  padding: 9px 0;
}
.flow-step + .flow-step {
  border-top: 1px solid var(--line);
}
.flow-num {
  background: var(--green);
  border-radius: 999px;
  color: #ffffff;
  font-size: 16px;
  font-weight: 900;
  height: 30px;
  line-height: 30px;
  text-align: center;
  width: 30px;
}
.flow-step b {
  color: var(--ink);
  display: block;
  font-size: 18px;
  margin-bottom: 4px;
}
.flow-step span {
  color: var(--muted);
  display: block;
  font-size: 15px;
  line-height: 1.38;
}
.loop-arrow {
  background: #f3f7f1;
  border: 1px solid #d5e2d0;
  border-radius: 12px;
  color: var(--green);
  font-size: 15px;
  font-weight: 800;
  margin: 10px 0 0 46px;
  padding: 8px 10px;
}
.event-grid {
  display: grid;
  grid-template-columns: .9fr 1.1fr;
  gap: 24px;
}
.event-list {
  display: grid;
  gap: 10px;
}
.event-pill {
  background: #ffffff;
  border: 1px solid var(--line);
  border-radius: 14px;
  box-shadow: 0 10px 22px rgba(23, 32, 21, .06);
  color: var(--ink);
  padding: 12px 15px;
}
.event-pill b {
  color: var(--green);
  display: block;
  font-size: 16px;
  margin-bottom: 4px;
}
.event-pill span {
  color: var(--muted);
  display: block;
  font-size: 15px;
  line-height: 1.35;
}
.state-board {
  background: #ffffff;
  border: 1px solid var(--line);
  border-radius: 20px;
  box-shadow: 0 18px 40px rgba(23, 32, 21, .08);
  padding: 20px;
}
.state-line {
  align-items: center;
  display: grid;
  grid-template-columns: 1fr 34px 1fr 34px 1fr;
  gap: 8px;
  margin: 10px 0 16px;
}
.state {
  background: #f6f8f4;
  border: 1px solid var(--line);
  border-radius: 14px;
  font-size: 16px;
  font-weight: 800;
  padding: 13px 8px;
  text-align: center;
}
.state-arrow {
  color: var(--green);
  font-size: 24px;
  font-weight: 900;
  text-align: center;
}
.state-board p {
  color: var(--muted);
  font-size: 17px;
  line-height: 1.42;
  margin: 0;
}
.tech-points {
  display: grid;
  gap: 10px;
  margin-top: 14px;
}
.tech-point {
  background: #fff;
  border-left: 6px solid var(--green);
  border-radius: 12px;
  box-shadow: 0 10px 22px rgba(23, 32, 21, .06);
  font-size: 16px;
  line-height: 1.36;
  padding: 11px 13px;
}
.tech-point b {
  color: var(--green);
}
</style>

<!-- _class: title-slide -->

<div class="title-grid">
<div>

# LLMのChatUIを動かそう

<p class="lead">コンソールで動くLLMを、ブラウザ上の対話UIとして使えるようにする。ここでは、そのために必要な実行構造を見ていく。</p>

<span class="tag">推論エンジン / APIサーバー / Chat UI</span>

<p class="question">目標: 個別のコードを覚えるのではなく、LLM対話アプリに共通する役割分担を理解する。</p>

</div>
<div>

![w:180](../web_ui/our_logo_transparent.png)

</div>
</div>

---

## ブラウザでLLMと対話するための実行構造

<p class="headline">ユーザーの入力は、画面からAPIを通って推論エンジンへ渡り、生成結果は同じ経路を逆向きに戻ってくる。</p>

<div class="flow">
  <div class="panel">
    <span class="label">③ 画面</span>
    <h3>Chat UI</h3>
    <p>入力を受け取り、生成中の応答を画面に反映する。</p>
    <div class="box">履歴、生成中状態、停止、再生成</div>
  </div>
  <div class="arrow">↔</div>
  <div class="panel">
    <span class="label">② 境界</span>
    <h3>APIサーバー</h3>
    <p>ブラウザと推論エンジンの間で、データの形をそろえる。</p>
    <div class="box">送る内容、返す内容、途中結果、会話保存</div>
  </div>
  <div class="arrow">↔</div>
  <div class="panel">
    <span class="label">① 計算</span>
    <h3>LLM推論エンジン</h3>
    <p>会話文脈を読み、次のトークンを計算する。</p>
    <div class="box">文字列を数値列にし、続きを少しずつ生成する</div>
  </div>
</div>

<div class="return-arrow">生成されたトークンは、推論エンジン → APIサーバー → Chat UI へ順に戻る</div>

<div class="repo-link"><b>このリポジトリでは:</b> 推論まわりをOllama、API境界を <code>ui_server.py</code>、画面と状態管理を <code>web_ui/</code> が担当する。</div>

---

## ① 推論エンジンでは何が起きるのか？

<p class="headline">LLMは「完成した返答」を一括で作るのではなく、文脈を読んだあと、次のトークンを順に生成する。</p>

<div class="split-wide">
<div>

<div class="inference-flow">
  <div class="flow-step">
    <div class="flow-num">1</div>
    <div>
      <b>入力をトークン列にする</b>
      <span>会話履歴と新しい入力をtokenizationし、prompt tokensとして扱う。</span>
    </div>
  </div>
  <div class="flow-step">
    <div class="flow-num">2</div>
    <div>
      <b>文脈をまとめて読む</b>
      <span>prefillで文脈全体を処理し、decodeで再利用する内部状態を作る。</span>
    </div>
  </div>
  <div class="flow-step">
    <div class="flow-num">3</div>
    <div>
      <b>続きを1トークンずつ決める</b>
      <span>decodeでlogitsを計算し、samplingで次のトークンを選ぶ。</span>
    </div>
  </div>
  <div class="loop-arrow">3を繰り返し、生成済みトークンを順に返す</div>
  <div class="flow-step">
    <div class="flow-num">4</div>
    <div>
      <b>APIサーバーへ返す</b>
      <span>生成されたトークン列が、画面へ届けるための出力になる。</span>
    </div>
  </div>
</div>

</div>
<div class="loop">
  <div class="loop-item"><b>tokenization</b><span>自然言語をモデルが扱える整数列へ変換する処理。</span></div>
  <div class="loop-item"><b>prefill</b><span>入力文脈をまとめて読む段階。履歴が長いほど最初の待ち時間に効く。</span></div>
  <div class="loop-item"><b>decode</b><span>続きを1単位ずつ生成する段階。逐次表示と対応する。</span></div>
  <div class="loop-item"><b>sampling</b><span>複数の候補から次に出すものを選ぶ段階。設定により出力の揺れ方が変わる。</span></div>
</div>
</div>

<div class="repo-link"><b>このリポジトリでは:</b> Ollamaを推論エンジン周辺の実行環境として使い、<code>ui_server.py</code> からモデル一覧とチャット生成を呼び出す。</div>

---

## ② APIサーバーとは

<p class="headline">ブラウザは、サーバーへ要求を送り、結果を受け取る。このやり取りの入口を決めるのがWeb APIである。</p>

<div class="split-wide">
<div>

<div class="inference-flow">
  <div class="flow-step">
    <div class="flow-num">1</div>
    <div>
      <b>ブラウザがHTTPリクエストを送る</b>
      <span>URLで入口を選び、必要なデータをJSONとして送る。</span>
    </div>
  </div>
  <div class="flow-step">
    <div class="flow-num">2</div>
    <div>
      <b>APIサーバーが処理を選ぶ</b>
      <span>モデル一覧、チャット生成、会話保存などの処理に振り分ける。</span>
    </div>
  </div>
  <div class="flow-step">
    <div class="flow-num">3</div>
    <div>
      <b>必要に応じて推論エンジンを呼ぶ</b>
      <span>UIには見せない実行環境の詳細をサーバー側に閉じ込める。</span>
    </div>
  </div>
  <div class="flow-step">
    <div class="flow-num">4</div>
    <div>
      <b>HTTPレスポンスとして返す</b>
      <span>JSON、エラー、または生成途中の断片をブラウザへ返す。</span>
    </div>
  </div>
</div>

</div>
<div class="loop">
  <div class="loop-item"><b>HTTP</b><span>ブラウザとサーバーがリクエストとレスポンスで通信するための基本的な仕組み。</span></div>
  <div class="loop-item"><b>Web API</b><span>どのURLに何を送ると何が返るか、というアプリ側の約束。</span></div>
  <div class="loop-item"><b>JSON</b><span>ブラウザとサーバーの間でデータを渡すためによく使われる形式。</span></div>
  <div class="loop-item"><b>stream</b><span>完成を待たず、生成途中の断片を順に返す通信の扱い方。</span></div>
</div>
</div>

<div class="repo-link"><b>このリポジトリでは:</b> <code>/api/models</code> がモデル選択肢、<code>/api/chat</code> がチャット生成、<code>/api/sessions</code> が会話保存を担当する。</div>

---

## ③ Web技術でChat UIを作る

<p class="headline">Chat UIは、画面の部品を用意し、サーバーへ通信し、返ってきた結果で画面を書き換えて作る。</p>

<div class="split-wide">
<div>

<div class="inference-flow">
  <div class="flow-step">
    <div class="flow-num">1</div>
    <div>
      <b>HTMLで画面の部品を用意する</b>
      <span>入力欄、送信ボタン、会話欄、モデル選択などを配置する。</span>
    </div>
  </div>
  <div class="flow-step">
    <div class="flow-num">2</div>
    <div>
      <b>JavaScriptで入力と履歴を読む</b>
      <span>ユーザー入力を会話履歴に加え、APIへ送るデータを作る。</span>
    </div>
  </div>
  <div class="flow-step">
    <div class="flow-num">3</div>
    <div>
      <b>fetchでAPIサーバーを呼ぶ</b>
      <span>ブラウザからサーバーへ通信し、返答を非同期に受け取る。</span>
    </div>
  </div>
  <div class="flow-step">
    <div class="flow-num">4</div>
    <div>
      <b>DOMを書き換えて表示する</b>
      <span>返ってきた文章や生成途中の断片を会話欄へ反映する。</span>
    </div>
  </div>
</div>

</div>
<div class="loop">
  <div class="loop-item"><b>HTML / CSS</b><span>HTMLは画面の構造、CSSは見た目を決める。</span></div>
  <div class="loop-item"><b>DOM</b><span>JavaScriptからHTMLの部品を読み書きするための仕組み。</span></div>
  <div class="loop-item"><b>fetch</b><span>ブラウザからサーバーへ通信を送るためのJavaScriptの機能。</span></div>
  <div class="loop-item"><b>非同期処理</b><span>通信の完了を待つ間も、画面操作を止めないための書き方。</span></div>
</div>
</div>

<div class="repo-link"><b>このリポジトリでは:</b> <code>index.html</code> が画面構造、<code>style.css</code> が見た目、<code>app.js</code> がAPI通信と画面更新を担当する。</div>

---

## 動かし方の概要

<p class="headline">動かすときは、推論エンジンを準備し、APIサーバーを起動し、ブラウザでChat UIを開く。</p>

<div class="flow">
  <div class="panel">
    <span class="label">手順 1</span>
    <h3>Ollamaを用意する</h3>
    <p>ローカルでLLMを実行できる状態にし、使いたいモデルを取得しておく。</p>
    <div class="box"><code>ollama pull ...</code></div>
  </div>
  <div class="arrow">→</div>
  <div class="panel">
    <span class="label">手順 2</span>
    <h3>APIサーバーを起動する</h3>
    <p>Web UIの配信とOllamaへの中継を行うPythonサーバーを立ち上げる。</p>
    <div class="box"><code>uv run ui_server.py</code></div>
  </div>
  <div class="arrow">→</div>
  <div class="panel">
    <span class="label">手順 3</span>
    <h3>ブラウザで開く</h3>
    <p>Chat UIからモデルを選び、メッセージを送ってストリーミング生成を確認する。</p>
    <div class="box"><code>http://127.0.0.1:8000</code></div>
  </div>
</div>

<div class="callout">インストール方法、モデル例、トラブル時の確認方法はREADMEにまとめてある。このスライドでは、実行の流れだけを押さえる。</div>
