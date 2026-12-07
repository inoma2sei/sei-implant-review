# Sei Implant Review Ver 1.0
無料の静的Webアプリ。Europe PMC REST APIでPubMed収載インプラント関連論文を検索します。APIキー不要。

## GitHub Pages
1. GitHubで新しいPublicリポジトリ `sei-implant-review` を作成。
2. ZIPを解凍して index.html, app.js, README.md をリポジトリ直下にアップロードしてコミット。
3. Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save。
4. Pagesに表示される公開URLを開く。iPhone Safariからホーム画面に追加可能（初版はオフラインPWA未対応）。

## 機能と限界
- 新着・重要候補・指針候補は別検索。期間とテーマ指定可。初期値90日。過去の指針は期間指定なしで検索。
- 1回50件。重要度の分類は出版種別とタイトルのみの暫定評価。取得済み範囲で並び替え。研究の質を保証しない。
- 保存は端末・ブラウザーごと。書誌情報のみ保存。原文アクセスは出版社の利用条件による。
- 自動翻訳、国内学会の直接監視、定期通知、オフライン対応は未実装。ネット接続必須。患者情報を検索に入力しない。
- API: https://europepmc.org/RestfulWebService
