# YUNYUN 焼小籠包 製造日報｜iPad縦画面専用HUD Webアプリ

Googleスプレッドシートへ記録を保存する、iPad縦画面（Portrait）最適化済みの製造日報PWAアプリです。

## プロジェクト構成

```text
/
├── index.html             # PWA対応メインHTML（iPad Safari ホーム画面追加対応）
├── styles.css             # キッチン現場HUDスタイル・Safe Area・A4縦印刷CSS
├── manifest.webmanifest   # PWAマニフェスト（portrait / standalone）
├── sw.js                  # Service Worker（オフラインキャッシュ・GAS通信透過）
├── icons/
│   ├── apple-touch-icon.png  # iPadホーム画面用アイコン (180×180)
│   ├── icon-192.png          # PWAアイコン (192×192)
│   └── icon-512.png          # PWAアイコン (512×512)
├── js/
│   ├── constants.js       # 17チェック項目・16箇所温度マスタ・HACCP・配合表・ユーティリティ
│   ├── store.js           # localStorage永続化・バリデーション・⑫→⑬⑭バッチ連動
│   ├── gas-client.js      # GAS Webアプリ通信（doPost保存 / doGet同期 / ping接続テスト）
│   ├── export.js          # 出力センター（単日・期間・月 CSV / TSV / A4縦PDF印刷）
│   └── app.js             # HUD画面描画・厳格温度ピッカー・キッチンテンキー・過去ログ
└── gas/
    └── Code.gs            # Googleスプレッドシート貼付用 Apps Script バックエンド
```

## Google Apps Script (`gas/Code.gs`) のセットアップ手順

1. 記録先となる Googleスプレッドシート を開く。
2. メニューから **「拡張機能」→「Apps Script」** を開く。
3. エディタに `gas/Code.gs` の内容をすべて貼り付けて保存する。
4. （任意）セキュリティを強化する場合は、`CONFIG.API_TOKEN` に任意のトークン文字列を設定する。
5. 右上の **「デプロイ」→「新しいデプロイ」** をクリックし、種類に **「ウェブアプリ」** を選択する。
   - **次のユーザーとして実行**: `自分`
   - **アクセスできるユーザー**: `全員`（または組織内ユーザー）
6. デプロイ完了後に表示される **ウェブアプリURL（`https://script.google.com/macros/s/.../exec`）** をコピーする。
7. アプリ内の **「確認・出力」→「GAS接続設定」** タブにURL（および設定した場合はAPIトークン）を貼り付け、**「🔌 接続テスト (ping)」** を実行する。

> 初回アクセスまたは初回送信時に、スプレッドシート内へ `日報蓄積DB` シートとヘッダー行が自動作成されます。同日付を再送信した場合は新規追記せず該当行を上書き更新します。

## iPad Safari でホーム画面に追加（PWA）する手順

1. 本プロジェクトを HTTPS 配信（GitHub Pages / Cloudflare Pages / Netlify / 社内HTTPSサーバー等）する。
2. iPad の **Safari** で公開URLを開く。
3. 画面右上の **共有ボタン（□↑）** をタップし、**「ホーム画面に追加」** を選ぶ。
4. ホーム画面の **「焼小籠包日報」** アイコンから起動すると、アドレスバーなしのフル画面（スタンドアロンPWA）＆PC検証バー非表示で動作します。
