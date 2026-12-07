# Sei Implant Review Ver 1.0.5
無料の静的Webアプリ。PubMed公式APIとEurope PMC REST APIでインプラント関連論文を検索します。APIキー不要。

## GitHub Pages
1. GitHubで新しいPublicリポジトリ `sei-implant-review` を作成。
2. ZIPを解凍して index.html, app.js, README.md をリポジトリ直下にアップロードしてコミット。
3. Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save。
4. Pagesに表示される公開URLを開く。iPhone Safariからホーム画面に追加可能（初版はオフラインPWA未対応）。

## 機能と限界
- 新着・重要候補・指針候補は別検索。期間とテーマ指定可。初期値90日。過去の指針は期間指定なしで検索。
- 1回25件。重要度の分類は出版種別とタイトルのみの暫定評価。取得済み範囲で並び替え。研究の質を保証しない。
- 保存は端末・ブラウザーごと。書誌情報のみ保存。原文アクセスは出版社の利用条件による。
- 抄録の自動翻訳、国内学会の直接監視、定期通知、オフライン対応は未実装。ネット接続必須。患者情報を検索に入力しない。
- API: https://europepmc.org/RestfulWebService

## Ver 1.0.1 更新内容（旧版）
- 通常のJSON通信に失敗した場合、Europe PMCのcallback方式（JSONP）を隔離iframe内で試行。外部プロキシ不使用。
- 通信タイムアウト・エラーの詳細・API直接確認リンクを追加。1回の取得を25件に変更。
- 実APIへの通信は公開環境での確認が必要。代替通信もAPI側の対応状況に依存。

## Ver 1.0.2
- PubMed ESearch / EFetch を優先し、Europe PMC直接JSONへフォールバック。JSONPを廃止。
- PubMedは1回25件、最大9999件の範囲で追加取得。APIの利用制限あり。
- 外部API通信は公開環境で要確認。検索結果の網羅性や品質は保証しない。

## Ver 1.0.4
- 重要候補・指針候補タブの説明を取得件数の直上に追加。新着・保存では非表示。通信・検索・分類・保存処理はVer 1.0.2のまま。

## Ver 1.0.5
- 日本語の歯科用語を英語検索語へ変換。複数語はAND、同義語はOR。未登録語は黙って除外せず、検索語の見直しまたは端末内英訳を案内。
- 「日本語タイトルを表示」で対応PCブラウザのTranslator APIを利用（初回モデル準備あり）。原題を保持し、機械翻訳と明記。新着・保存・追加取得にも適用。非対応端末では各論文の外部翻訳リンクから確認できる。
- 検索語の英訳は確認後に検索する。外部翻訳リンクは利用者がクリックしたときのみ送信。患者情報を入力しない。
- PubMed/Europe PMC通信、保存キー、分類ルールは従来通り。翻訳は誤訳の可能性があり原文を確認する。
- 端末内翻訳仕様：https://developer.chrome.com/docs/ai/translator-api
