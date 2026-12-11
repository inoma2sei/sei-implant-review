# Sei Implant Review Ver 1.4.3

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
- 国内学会の直接監視、定期通知、オフライン対応は未実装。ネット接続必須。患者情報を検索に入力しない。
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

## Ver 1.0.6
- 検索語を英訳ボタンと通常時の英訳候補を削除。検索・更新だけで日本語辞書変換、未登録語は対応ブラウザの端末内自動英訳を試みる。
- 自動英訳できない場合のみ案内・手動の外部翻訳リンクを表示。日本語の入力欄は書き換えない。翻訳のための外部送信は利用者がリンクを押した場合のみ。
- 検索語の変更・タブ切替時には古い翻訳結果で検索しない。翻訳済み検索語はその画面内で再利用。既存のタイトル翻訳・API通信・保存・分類・タブ説明は維持。

## Ver 1.0.7
- OpenAlex API（APIキーなしの無料利用範囲）でPMIDを25件ずつ照合し、被引用数を取得。文献検索とは独立し、失敗しても論文は表示する。セッション内で取得結果を再利用し、通信失敗時は再取得ボタンを表示。
- 新着順、被引用数順、年間被引用数順、重要度順の4種類。取得済み文献（保存タブは保存済み文献）のみを並べ替え、全検索結果の順位ではない。重要候補・指針候補の初期表示は重要度順、それ以外は新着順。
- 年間被引用数は被引用数÷max(1, 現在年－掲載年)の概算。掲載年不明は年間値不明。0件と未収載・通信失敗を区別し、不明値は引用数の並び替えで末尾にする。
- OpenAlexの登録範囲・更新時期・利用制限に依存。被引用数は研究の質や推奨を示さない。実際のAPI通信・CORSは公開環境で要確認。https://help.openalex.org/api/
- 既存のPubMed優先検索、日本語検索・翻訳、保存キー、タブ説明を維持。

## Ver 1.0.8
- 並び替えに「被引用数順（全体）」を追加。OpenAlexのタイトル・抄録検索、PMIDありフィルター、被引用数降順のAPI検索で、取得前の検索母集団から上位を1回25件取得。基本ページングは最大1万件。PubMedの書誌・抄録をPMIDで取得し、失敗時はOpenAlex書誌のみと明記。
- 最低被引用数は指定なし・10・50・100・250・500・1000件以上。選択すると全体ランキングへ切替。通常の並び替えへ戻すと閾値は解除され、従来のPubMed優先検索へ戻る。保存は従来のローカル並び替えのみ。
- OpenAlex検索とPubMed検索は収載範囲・検索仕様が異なるため件数は一致しない。全体ランキングの重要・指針候補はタイトル語で近似する。年間被引用数順・重要度順等は取得済み範囲のみ。
- APIキーを埋め込まない無料の基本検索。無料利用上限、通信失敗、API仕様変更があり得る。全体ランキング失敗時に通常検索へ黙って切り替えない。
- 公式仕様: https://help.openalex.org/api/searching/ ・ https://help.openalex.org/api/filtering/ ・ https://help.openalex.org/api/sorting/ ・ https://help.openalex.org/api/authentication/

## Ver 1.0.9
- 文献・研究デザインフィルター（全件、ガイドライン、コンセンサス、SR、メタ解析、RCT、コホート、症例対照、横断、症例報告・集積、基礎・動物）。期間・テーマ・キーワード・候補タブとANDで組み合わせる。
- PubMed/Europe PMCでは出版種別（利用可能な種別のみ）とタイトル語のORによる候補検索。全体ランキングはOpenAlexのタイトル語による近似検索で、候補タブ条件とAND。保存タブは対象外。
- 各カードに文献・研究デザイン候補と判定根拠を併記。複数分類可。タイトル語だけの推定は明示し、レビュー・プロトコル内の他研究デザインの言及は一部除外。検索一致とカード分類が一致しない場合あり。研究の質は判定しない。
- コホート等はタイトルに明記されない研究の取りこぼしがある。全文・抄録の研究方法を確認すること。既存の通信・保存・日本語翻訳・引用情報取得を維持。
- PubMed検索仕様: https://pubmed.ncbi.nlm.nih.gov/help/

## Ver 1.0.10
- 掲載誌フィルターを追加。雑誌指定なし・主要12誌まとめて・各誌個別を選択。既存の検索条件とANDで併用。保存タブでは無効。
- NLM Catalogの冊子版・電子版ISSNを採用。IJOIには前身のEJOIのISSNも含む。PubMedは[ta]、Europe PMCはISSN、OpenAlex全体ランキングはprimary_location.source.issnで検索時に絞る。APIの検索対象・書誌情報の差により漏れや件数差があり得る。
- 主要誌は学習用の選定で品質・インパクトファクターによる順位ではない。従来のインプラント検索条件は維持。
- 公式資料: https://www.ncbi.nlm.nih.gov/nlmcatalog/ ・ https://pubmed.ncbi.nlm.nih.gov/help/ ・ https://europepmc.org/RestfulWebService ・ https://help.openalex.org/api/filtering/

| 掲載誌 | ISSN |
|---|---|
| Clinical Oral Implants Research | 0905-7161, 1600-0501 |
| Clinical Implant Dentistry and Related Research | 1523-0899, 1708-8208 |
| International Journal of Oral & Maxillofacial Implants | 0882-2786, 1942-4434 |
| International Journal of Oral Implantology（旧EJOI含む） | 2631-6420, 2631-6439, 1756-2406, 1756-2414 |
| Journal of Oral Implantology | 0160-6972, 1548-1336 |
| International Journal of Implant Dentistry | 2198-4034 |
| Journal of Clinical Periodontology | 0303-6979, 1600-051X |
| Journal of Periodontology | 0022-3492, 1943-3670 |
| Journal of Prosthetic Dentistry | 0022-3913, 1097-6841 |
| International Journal of Oral and Maxillofacial Surgery | 0901-5027, 1399-0020 |
| Journal of Dental Research | 0022-0345, 1544-0591 |
| Clinical Oral Investigations | 1432-6981, 1436-3771 |

## Ver 1.0.11
- 抄録を展開し「日本語抄録を表示」を押すと、対応ブラウザのTranslator APIで個別に英日翻訳。初回は言語モデルの準備が必要な場合あり。原文は常に併記し、翻訳は機械翻訳と明示。
- 長文は段落・文境界を優先して分割。翻訳結果はセッション内で最大60件再利用。非対応・失敗時は原文と外部翻訳リンクを利用可能。外部送信はリンクを押した場合のみ（長文は分割リンク）。
- 保存は従来どおり書誌情報のみ。抄録未収載・未取得の場合は翻訳ボタンなし。日本語検索・タイトル翻訳・掲載誌・引用数など既存機能は維持。
- 翻訳は要約やエビデンス評価ではない。専門用語、数値、否定表現、統計結果は必ず原文で確認。公開環境での実翻訳・外部翻訳先の動作は要確認。公式仕様: https://developer.chrome.com/docs/ai/translator-api?hl=ja

## Ver 1.1：公式ガイドラインライブラリ（2026-12-07確認）
- 論文検索と独立した画面。既存の検索状態・保存は維持。
- 国内・海外、資料種別、テーマ、キーワードで10件の手動登録資料を絞り込み可能。
- 書誌情報と公式リンクのみ。本文の転載、独自の推奨度判定、自動改訂監視は行わない。発行年不明・更新型資料はその旨を明記。閲覧条件・版は公式ページで確認。
- 登録資料と確認元：
  - 口腔インプラント治療指針2024：https://www.shika-implant.org/publication/guide/ / https://www.shika-implant.org/info/4562/
  - インプラント周囲疾患の予防と治療：EFP S3診療ガイドライン：https://www.efp.org/education/continuing-education/clinical-guidelines/guideline-on-treatment-of-peri-implant-diseases/ / https://doi.org/10.1111/jcpe.13823 / https://pubmed.ncbi.nlm.nih.gov/37271498/
  - 第7回 ITI コンセンサス会議報告：https://network.iti.org/academy/publications/proceedings-of-iti-consensus-conferences/proceedings-of-the-seventh-iti-consensus-conference-2023
  - インプラントのメインテナンスに関する学会見解：https://www.shika-implant.org/publication/opinion/ / https://www.perio.jp/publication/position.shtml
  - 歯周病患者における口腔インプラント治療指針およびエビデンス2018：https://minds.jcqhc.or.jp/summary/c00497/
  - 第1回 GCCG：上顎無歯顎のリハビリテーション：https://gccg.online/ / https://eao.org/scientific-resources/consensus-conference/
  - ITI コンセンサス資料一覧：https://network.iti.org/academy/publications/proceedings-of-iti-consensus-conferences / https://academy.iti.org/academy/consensus-database
  - EAO コンセンサス会議報告一覧：https://eao.org/scientific-resources/consensus-conference/
  - 歯科診療ガイドラインライブラリ：https://www.jads.jp/guideline/
  - インプラント治療のためのチェックリスト：https://www.shika-implant.org/publication/check/

## Ver 1.2（2026-12-07）
- 独立した初心者向け必読論文集：20件、12分野。学習モードは未追加。
- 選定理由、読む際の注意、研究デザイン、学習上の優先度、確認範囲、ガイドラインとの関係、PMID、確認済みDOI（ある場合のみ）を表示。DOI未確認の文献はPubMedから原文へ移動。
- PubMedの書誌・公開抄録情報を中心に選定。全文精読、専門家による監修、正式な質評価・GRADE、訂正撤回の網羅確認は未実施。選定は非網羅的で、ガイドライン引用は確認済みと未確認を区別。
- EFP S3 (https://doi.org/10.1111/jcpe.13823) の本文 R5.5・R5.6等でCarra et al.の引用を確認。
- 既存の論文検索と公式ガイドラインは維持。必読論文集は手動登録のため自動更新なし。

### 登録文献の照合先（PubMed）
- インプラントの10年生存率 (2019) https://pubmed.ncbi.nlm.nih.gov/30904559/
- 10年以上の生存・成功・生物学的健康 (2026) https://pubmed.ncbi.nlm.nih.gov/42867085/
- 喫煙と早期インプラント失敗 (2024) https://pubmed.ncbi.nlm.nih.gov/39393606/
- 糖尿病患者のインプラント治療成績 (2026) https://pubmed.ncbi.nlm.nih.gov/42177496/
- 周囲疾患の頻度と全身・行動・患者関連リスク (2025) https://pubmed.ncbi.nlm.nih.gov/40489307/
- ADA・AAOMRの歯科画像診断・CBCT推奨 (2026) https://pubmed.ncbi.nlm.nih.gov/41500761/
- 静的ガイド手術の精度 (2018) https://pubmed.ncbi.nlm.nih.gov/30328191/
- 部分欠損患者の埋入・荷重プロトコルの最新エビデンス (2026) https://pubmed.ncbi.nlm.nih.gov/41574557/
- 第7回ITI：埋入と荷重のプロトコル (2023) https://pubmed.ncbi.nlm.nih.gov/37750529/
- 垂直的歯槽堤増大術の有効性 (2019) https://pubmed.ncbi.nlm.nih.gov/30667522/
- 垂直的骨欠損に対する術式比較 (2023) https://pubmed.ncbi.nlm.nih.gov/37495541/
- ショートインプラントと上顎洞底挙上併用の10年比較 (2024) https://pubmed.ncbi.nlm.nih.gov/38296249/
- インプラント周囲角化粘膜の意義 (2022) https://pubmed.ncbi.nlm.nih.gov/35763021/
- インプラント支持単冠の生存率と合併症 (2012) https://pubmed.ncbi.nlm.nih.gov/23062124/
- 骨造成を伴わない埋入時の抗菌薬予防投与 (2026) https://pubmed.ncbi.nlm.nih.gov/42677885/
- ルーチンの抗菌薬予防投与と早期失敗 (2024) https://pubmed.ncbi.nlm.nih.gov/39054434/
- インプラント周囲疾患の一次予防 (2023) https://pubmed.ncbi.nlm.nih.gov/36807599/
- インプラント周囲疾患の国際分類 (2018) https://pubmed.ncbi.nlm.nih.gov/29926955/
- AO/AAP インプラント周囲疾患の予防と管理 (2025) https://pubmed.ncbi.nlm.nih.gov/40501397/
- 周囲炎治療後のプロービング深さ減少 (2025) https://pubmed.ncbi.nlm.nih.gov/39948703/

## Ver 1.2.1（2026-12-07）
- 必読論文20件追加（計40件、12分野）。既存20件・機能は維持。学習モードは未追加。
- 新規文献はPubMed書誌・抄録検索表示を確認し、一部は抄録本文を確認。全文精読・正式な質評価・撤回訂正の網羅確認は未実施。未確認のDOIやガイドラインとの関係は断定しない。
- 発行年は冊子掲載年を優先し、オンライン公開のみの資料は公開年を使用。

### 追加20件の照合先（PubMed）
- インプラントの長期成績と成功基準の古典 (1986) https://pubmed.ncbi.nlm.nih.gov/3527955/
- 糖尿病とインプラントの治療成績：更新レビュー (2022) https://pubmed.ncbi.nlm.nih.gov/34978649/
- 骨粗鬆症の骨吸収抑制薬とインプラント (2025) https://pubmed.ncbi.nlm.nih.gov/40335186/
- フリーハンド・静的・動的・ロボット支援埋入の精度 (2025) https://pubmed.ncbi.nlm.nih.gov/40221370/
- インプラント埋入と下歯槽神経損傷 (2025) https://pubmed.ncbi.nlm.nih.gov/40192114/
- 埋入トルクと共振周波数分析の関係 (2018) https://pubmed.ncbi.nlm.nih.gov/29194944/
- 抜歯窩と治癒済み部位での初期固定の比較 (2025) https://pubmed.ncbi.nlm.nih.gov/40047361/
- 上顎審美領域単独歯の即時埋入・即時荷重の症例選択 (2023) https://pubmed.ncbi.nlm.nih.gov/37750515/
- EAO：即時埋入で硬・軟組織の安定を得るための考え方 (2023) https://pubmed.ncbi.nlm.nih.gov/37921675/
- コラーゲン膜と粒状骨補填材によるGBR (2018) https://pubmed.ncbi.nlm.nih.gov/28938035/
- ショートインプラントと長いインプラントの臨床条件別比較 (2024) https://pubmed.ncbi.nlm.nih.gov/38764386/
- 上顎洞底挙上の合併症と管理 (2022) https://pubmed.ncbi.nlm.nih.gov/35737681/
- ショートインプラントと洞底挙上併用の5年比較 (2022) https://pubmed.ncbi.nlm.nih.gov/35806845/
- ITI：骨の寸法と軟組織増大処置 (2023) https://pubmed.ncbi.nlm.nih.gov/37750519/
- 即時埋入時の結合組織移植と無細胞真皮基質の比較 (2024) https://pubmed.ncbi.nlm.nih.gov/39517558/
- ITI：インプラント補綴の技術的進歩 (2023) https://pubmed.ncbi.nlm.nih.gov/37750528/
- インプラント支持固定性補綴の長期生存と合併症 (2012) https://pubmed.ncbi.nlm.nih.gov/23062125/
- セメント固定式とスクリュー固定式の比較 (2012) https://pubmed.ncbi.nlm.nih.gov/23062142/
- インプラント周囲炎治療後の再発・進行予防のための支持療法 (2023) https://pubmed.ncbi.nlm.nih.gov/37339881/
- 周囲粘膜炎に対する非外科的な機械的・物理的治療 (2023) https://pubmed.ncbi.nlm.nih.gov/36802083/

## Ver 1.2.2（2026-12-07）
- 必読論文20件追加（計60件、12分野）。既存40件、公式資料、検索・翻訳・引用数機能を維持。学習モードは未追加。
- PubMedの書誌・公開抄録検索表示を確認。一部は抄録本文を確認。全文精読・正式な質評価・撤回訂正の網羅確認は未実施。個別推奨との関係は確認できたものだけ記載。
- EFP S3ガイドライン：https://doi.org/10.1111/jcpe.13823 ／ ITI第7回会議序文：https://doi.org/10.1111/clr.14143

### 追加20件の照合先（PubMed）
- 高齢者のインプラント治療成績 (2017) https://pubmed.ncbi.nlm.nih.gov/27273468/
- 歯周病既往とインプラント失敗・周囲炎 (2024) https://pubmed.ncbi.nlm.nih.gov/38720611/
- 動的ナビゲーションによる埋入精度 (2021) https://pubmed.ncbi.nlm.nih.gov/33635397/
- 高い埋入トルクと失敗・合併症 (2021) https://pubmed.ncbi.nlm.nih.gov/33764648/
- 低い埋入トルクと即時荷重の生存率 (2023) https://pubmed.ncbi.nlm.nih.gov/36217696/
- 部分欠損における埋入・荷重時期の分類 (2018) https://pubmed.ncbi.nlm.nih.gov/30328194/
- 部位別の単独インプラント埋入・荷重時期 (2021) https://pubmed.ncbi.nlm.nih.gov/34411212/
- 水平的骨造成の術式比較 (2024) https://pubmed.ncbi.nlm.nih.gov/39161939/
- 抜歯窩保存と早期埋入の比較 (2024) https://pubmed.ncbi.nlm.nih.gov/38850092/
- 経歯槽頂法と側方アプローチの比較 (2023) https://pubmed.ncbi.nlm.nih.gov/37548090/
- 上顎洞底挙上2術式の6年追跡 (2023) https://pubmed.ncbi.nlm.nih.gov/37303113/
- 軟組織増大処置とインプラント周囲の健康 (2018) https://pubmed.ncbi.nlm.nih.gov/29498129/
- アバットメント材料とインプラント周囲組織 (2023) https://pubmed.ncbi.nlm.nih.gov/37750527/
- 固定性全顎補綴とオーバーデンチャーの患者報告アウトカム (2023) https://pubmed.ncbi.nlm.nih.gov/37750530/
- メインテナンスと周囲疾患の予防 (2016) https://pubmed.ncbi.nlm.nih.gov/26701350/
- 全顎固定性補綴の取り外しと支持療法 (2024) https://pubmed.ncbi.nlm.nih.gov/38501398/
- 周囲炎外科治療後の支持療法と5年成績 (2018) https://pubmed.ncbi.nlm.nih.gov/27335316/
- インプラント手術後の疼痛管理 (2021) https://pubmed.ncbi.nlm.nih.gov/33839939/
- 周囲炎の非外科的治療における補助療法 (2023) https://pubmed.ncbi.nlm.nih.gov/37143407/
- 周囲炎に対する骨再建療法 (2023) https://pubmed.ncbi.nlm.nih.gov/36635029/

## Ver 1.2.3（2026-12-07）
- 必読論文20件追加（計80件）。旧60件は変更なし。基礎・診断・軟組織・周術期管理を重点補強。
- PubMed書誌と公開抄録検索表示、一部の抄録本文・出版社情報を確認。全文精読・正式な質評価・訂正撤回の網羅確認は未実施。年は原則掲載年、オンライン先行のものは確認できた公開年。学習モードは未追加。

### 追加20件の照合先（PubMed）
- オッセオインテグレーションと無歯顎の15年研究 (1981) https://pubmed.ncbi.nlm.nih.gov/6809663/
- インプラント周囲の初期創傷治癒 (2005) https://pubmed.ncbi.nlm.nih.gov/15973954/
- インプラントの20年生存率 (2024) https://pubmed.ncbi.nlm.nih.gov/39305362/
- 術前CBCTの線形計測精度 (2018) https://pubmed.ncbi.nlm.nih.gov/30328204/
- 低線量CBCTの計測精度 (2024) https://pubmed.ncbi.nlm.nih.gov/38429951/
- AIによるインプラント治療計画 (2025) https://pubmed.ncbi.nlm.nih.gov/38653687/
- 軟組織厚と辺縁骨レベル (2023) https://pubmed.ncbi.nlm.nih.gov/36737243/
- EAO：インプラント周囲軟組織管理 (2021) https://pubmed.ncbi.nlm.nih.gov/34145925/
- 即時埋入時の軟組織増大と審美・患者評価 (2025) https://pubmed.ncbi.nlm.nih.gov/40793935/
- 角化粘膜とインプラント周囲の健康 (2013) https://pubmed.ncbi.nlm.nih.gov/23451989/
- 抗凝固薬・抗血小板薬と埋入手術時の出血 (2023) https://pubmed.ncbi.nlm.nih.gov/35763663/
- 抗血栓療法中のインプラント埋入後出血 (2025) https://pubmed.ncbi.nlm.nih.gov/41503325/
- DOAC服用患者のインプラント術後出血 (2025) https://pubmed.ncbi.nlm.nih.gov/41440334/
- 頭頸部放射線治療後のインプラントと顎骨壊死 (2021) https://pubmed.ncbi.nlm.nih.gov/34401944/
- 歯槽骨頂レベルと骨頂下埋入の比較 (2022) https://pubmed.ncbi.nlm.nih.gov/33358610/
- プラットフォームスイッチングの3年以上の成績 (2021) https://pubmed.ncbi.nlm.nih.gov/34698714/
- 垂直的GBRの治癒合併症と骨増大量 (2022) https://pubmed.ncbi.nlm.nih.gov/35048503/
- 骨造成術式ごとの合併症 (2026) https://pubmed.ncbi.nlm.nih.gov/41077306/
- 単独インプラントの補綴因子と周囲炎 (2023) https://pubmed.ncbi.nlm.nih.gov/37642348/
- 天然歯の歯内療法による保存とインプラント補綴の比較 (2026) https://pubmed.ncbi.nlm.nih.gov/43002373/


## Ver 1.2.4（2026-12-07）
- 必読論文集に20本追加し100本。既存80件を維持。12分野・既存検索・公式資料集・学習優先度を維持。
- 既存80件のPMID・登録済みDOI重複、必須項目、分野、優先度、年、選定理由・注意・確認範囲の記載を点検。全80件の書誌を外部APIで再照合することは通信制限で未実施。
- 既存の重要5件（PMID 42677885、41500761、43002373、36807599、36635029）のPubMed書誌・公開抄録の検索表示を再確認。全件の独立した質評価・全文精読・訂正撤回確認は未実施。
- 新規20件はPubMedの公開書誌・抄録検索表示を確認。一部は抄録本文を確認。DOIは確認できたもののみ記載。化学的除染レビューとEFP S3ガイドラインの支持文献関係を確認。
- 年は確認した刊行年を採用（オンライン先行年と冊子年が異なることがある）。学習上の選定であり正式な専門家監修・GRADE評価ではない。
- API通信・翻訳・保存処理には変更なし。公開ブラウザでの実通信は未検証。

### 追加文献（20件）
- 10年以上の生存率・成功率の評価 (2015) https://pubmed.ncbi.nlm.nih.gov/25467739/
- 20年以上の前向き研究における生存率・辺縁骨吸収 (2026) https://pubmed.ncbi.nlm.nih.gov/42173763/
- 約1万本のインプラントの最長22年追跡 (2021) https://pubmed.ncbi.nlm.nih.gov/33768695/
- 即時埋入と待時埋入の生存率比較 (2023) https://pubmed.ncbi.nlm.nih.gov/37754338/
- 感染部位と非感染部位への即時埋入 (2019) https://pubmed.ncbi.nlm.nih.gov/31232386/
- 単独インプラントの即時・早期・通常荷重の比較 (2026) https://pubmed.ncbi.nlm.nih.gov/42386429/
- 経歯槽頂的上顎洞底挙上の臨床成績 (2024) https://pubmed.ncbi.nlm.nih.gov/39098575/
- 上顎洞底挙上における骨補填の有無 (2025) https://pubmed.ncbi.nlm.nih.gov/39859086/
- 経歯槽頂法のメタ解析の方法論と解釈 (2026) https://pubmed.ncbi.nlm.nih.gov/42645457/
- 周囲炎外科治療後の再発・進行リスク (2020) https://pubmed.ncbi.nlm.nih.gov/32870513/
- インプラント長期管理のセルフケアと専門的ケア (2024) https://pubmed.ncbi.nlm.nih.gov/39476119/
- 周囲疾患治療後の支持療法と再発 (2026) https://pubmed.ncbi.nlm.nih.gov/39436729/
- 固定性インプラント補綴後10年の維持管理負担 (2025) https://pubmed.ncbi.nlm.nih.gov/39396916/
- 周囲炎の非再建外科治療：アクセスフラップと骨切除 (2025) https://pubmed.ncbi.nlm.nih.gov/40476897/
- 表面除染法とバイオフィルム除去・再骨結合 (2025) https://pubmed.ncbi.nlm.nih.gov/40476898/
- 周囲炎外科治療時の化学的表面除染 (2023) https://pubmed.ncbi.nlm.nih.gov/36792071/
- 第7回ITI：部分・全部欠損患者の治療による利益 (2023) https://pubmed.ncbi.nlm.nih.gov/37750516/
- ジルコニア系とメタルセラミックのインプラント支持単冠 (2018) https://pubmed.ncbi.nlm.nih.gov/30328190/
- 下顎オーバーデンチャーのアタッチメントとインプラント本数 (2022) https://pubmed.ncbi.nlm.nih.gov/34588403/
- 早期インプラント失敗の原因分類 (2026) https://pubmed.ncbi.nlm.nih.gov/42414757/


## Ver 1.3 臨床疑問別エビデンス集
- 初期10問。公式推奨、国際コンセンサス、リスク研究、結論が限定的な研究を区別。根拠から読み取れること・適用範囲・注意点・公式資料・関連論文・確認日を掲載。
- 日本語・英語・PMID検索、分野・情報種別フィルター、検索解除。必読論文集への直接移動（該当PMIDで絞り込み）、PubMed新着検索リンク。通常のモード切替では既存検索条件を保持する。スマートフォンでは上部4ボタンを2列表示。
- 既存100本・公式資料10件・論文検索コードを維持。新たなAPIや課金は不要。
- 2026-12-07に公式資料の該当箇所、公開抄録または検索表示を確認。EFP R5.5/R5.6/R7.1/R8.9は該当原文を確認。抗菌薬の2024年・2026年レビューの異なる結論を併記。臨床疑問集の記述は学習用要約で、正式な診療指針・GRADE評価ではない。全100本の原文再評価、全論文の全文批判的吟味、訂正・撤回の網羅確認、専門家監修、公開ブラウザ実動作は未実施。
- 各疑問の出典（原文へのリンク）：

### インプラント埋入前に抗菌薬は必要か？
- Cochrane公式レビュー: https://www.cochrane.org/evidence/CD004152_what-are-effects-antibiotics-dental-implant-placement-without-addition-bone-tissue-bone-augmentation
- 2024年レビュー本文: https://doi.org/10.1186/s12903-024-04611-0
- PMID 42677885 (2026年Cochraneレビュー): https://pubmed.ncbi.nlm.nih.gov/42677885/
- PMID 39054434 (異なる結論の比較文献): https://pubmed.ncbi.nlm.nih.gov/39054434/

### 埋入トルクは高いほどよいのか？
- 2021年レビュー抄録: https://pubmed.ncbi.nlm.nih.gov/33764648/
- PMID 33764648 (高トルクの比較レビュー): https://pubmed.ncbi.nlm.nih.gov/33764648/
- PMID 29194944 (初期固定の測定指標を学ぶ関連レビュー): https://pubmed.ncbi.nlm.nih.gov/29194944/

### CBCTは術前に何を確認するために使うのか？
- ADA・AAOMR 2026共同推奨: https://doi.org/10.1016/j.adaj.2025.10.013
- 推奨内容の要約（Guideline Central）: https://www.guidelinecentral.com/guideline/4985086/
- ITI 計測精度のコンセンサス: https://network.iti.org/academy/consensus-database/consensus-statement/-/consensus/accuracy-of-linear-measurements-on-cbct-images-related-to-presurgical-implant-treatment-planning/1819
- PMID 41500761 (共同臨床推奨そのもの): https://pubmed.ncbi.nlm.nih.gov/41500761/
- PMID 30328204 (計測精度に関する関連レビュー): https://pubmed.ncbi.nlm.nih.gov/30328204/

### 抜歯即時埋入・即時荷重はどのような症例に適するか？
- ITI 2023 症例選択の公式資料: https://network.iti.org/academy/consensus-database/consensus-statement/-/consensus/selection-criteria-for-immediate-implant-placement-and-immediate-loading-for-single-tooth-replacement-in-the-maxillary-esthetic-zone/2305
- Group 5コンセンサス原著: https://doi.org/10.1111/clr.14137
- PMID 37750529 (ITI Group 5報告そのもの): https://pubmed.ncbi.nlm.nih.gov/37750529/
- PMID 37750515 (コンセンサスの基礎レビュー): https://pubmed.ncbi.nlm.nih.gov/37750515/

### インプラント周囲の角化粘膜は何mm必要か？
- コンセンサス原著・公開抄録: https://pubmed.ncbi.nlm.nih.gov/35763021/
- PMID 35763021 (コンセンサス報告そのもの): https://pubmed.ncbi.nlm.nih.gov/35763021/
- PMID 23451989 (角化粘膜と周囲組織に関する関連レビュー): https://pubmed.ncbi.nlm.nih.gov/23451989/

### 歯周病の既往がある患者はインプラント治療を受けられるか？
- 2024年レビュー抄録: https://pubmed.ncbi.nlm.nih.gov/38720611/
- 関連指針：EFP S3 2023: https://doi.org/10.1111/jcpe.13823
- PMID 38720611 (リスク因子の比較レビュー): https://pubmed.ncbi.nlm.nih.gov/38720611/
- PMID 36807599 (予防・リスク管理に関する関連レビュー): https://pubmed.ncbi.nlm.nih.gov/36807599/

### 糖尿病患者では血糖管理がなぜ重要なのか？
- EFP S3原文・R5.5: https://doi.org/10.1111/jcpe.13823
- PMID 36807599 (R5.5の支持文献): https://pubmed.ncbi.nlm.nih.gov/36807599/
- PMID 34978649 (糖尿病と治療成績の関連レビュー（引用関係未確認）): https://pubmed.ncbi.nlm.nih.gov/34978649/

### インプラントのメインテナンスはなぜ必要か？
- EFP S3原文・R5.6: https://doi.org/10.1111/jcpe.13823
- PMID 36807599 (R5.6の支持文献): https://pubmed.ncbi.nlm.nih.gov/36807599/
- PMID 37339881 (治療後の支持療法に関する関連レビュー（個別対応未確認）): https://pubmed.ncbi.nlm.nih.gov/37339881/

### 周囲粘膜炎とインプラント周囲炎はどう区別するか？
- 2018年国際分類の原著抄録: https://pubmed.ncbi.nlm.nih.gov/29926955/
- 関連指針：EFP S3: https://doi.org/10.1111/jcpe.13823
- PMID 29926955 (国際分類コンセンサスそのもの): https://pubmed.ncbi.nlm.nih.gov/29926955/
- PMID 36802083 (粘膜炎治療の関連レビュー): https://pubmed.ncbi.nlm.nih.gov/36802083/

### インプラント周囲炎は最初から外科治療すべきか？
- EFP S3原文・R7.1／R8.9: https://doi.org/10.1111/jcpe.13823
- PMID 37143407 (非外科治療の補助療法・関連レビュー（R7.9等）): https://pubmed.ncbi.nlm.nih.gov/37143407/
- PMID 36635029 (骨再建の支持文献（R8.9等）): https://pubmed.ncbi.nlm.nih.gov/36635029/

## Ver 1.3.1 臨床疑問20問（2026-12-08）
- 既存10問・必読論文100本・公式資料10件を維持し、CQ11–20を追加。新規API・課金なし。
- 新規カードは確認範囲を個別表示。主に公開抄録の検索表示を確認し、CQ17の2024年RCTは抄録本文を確認。全論文の全文吟味・撤回の網羅確認・国内指針の再評価・専門家監修は未実施。CQ14の推奨は原著著者の評価で、独自GRADEではない。
- 薬剤関連は一律の休薬指示を行わない。研究結果と推奨を区別。

### CQ11 インプラントは10年後もどのくらい残っているのか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2019年：インプラントの10年生存率（PubMed）: https://pubmed.ncbi.nlm.nih.gov/30904559/
- 2021年：約1万本のインプラントの最長22年追跡（PubMed）: https://pubmed.ncbi.nlm.nih.gov/33768695/

### CQ12 喫煙はインプラントの早期失敗に関係するか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2024年：喫煙と早期インプラント失敗（PubMed）: https://pubmed.ncbi.nlm.nih.gov/39393606/

### CQ13 高齢であることだけでインプラント治療の禁忌になるか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2017年：高齢者のインプラント治療成績（PubMed）: https://pubmed.ncbi.nlm.nih.gov/27273468/

### CQ14 骨吸収抑制薬を使用している患者はインプラント治療を受けられるか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2025年：骨粗鬆症の骨吸収抑制薬とインプラント（PubMed）: https://pubmed.ncbi.nlm.nih.gov/40335186/

### CQ15 サージカルガイドを使えば計画通りの位置に埋入できるか？
- 確認範囲：PubMed公開抄録・ITI公式資料の検索表示（全文未確認）
- 2018年：静的ガイド手術の精度（PubMed）: https://pubmed.ncbi.nlm.nih.gov/30328191/
- ITI公式コンセンサス：静的ガイド手術の精度: https://network.iti.org/academy/consensus-database/consensus-statement/-/consensus/accuracy-of-static-computer-aided-implant-surgery/1820

### CQ16 垂直的骨造成は骨が多く増える術式ほどよいのか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2019年：垂直的歯槽堤増大術の有効性（PubMed）: https://pubmed.ncbi.nlm.nih.gov/30667522/
- 2023年：垂直的骨欠損に対する術式比較（PubMed）: https://pubmed.ncbi.nlm.nih.gov/37495541/

### CQ17 上顎臼歯部の骨高が不足すると必ずサイナスリフトが必要か？
- 確認範囲：2024年RCTのPubMed抄録本文・2022年SRの検索表示（全文未確認）
- 2024年：ショートインプラントと上顎洞底挙上併用の10年比較（PubMed）: https://pubmed.ncbi.nlm.nih.gov/38296249/
- 2022年：ショートインプラントと洞底挙上併用の5年比較（PubMed）: https://pubmed.ncbi.nlm.nih.gov/35806845/

### CQ18 スクリュー固定式とセメント固定式はどちらがよいか？
- 確認範囲：PubMed公開抄録・ITI公式資料の検索表示（全文未確認）
- 2012年：セメント固定式とスクリュー固定式の比較（PubMed）: https://pubmed.ncbi.nlm.nih.gov/23062142/
- ITI公式コンセンサス：固定性補綴の固定方式: https://academy.iti.org/academy/consensus-database/consensus-statement/-/consensus/clinical-performance-of-screw-versus-cement-retained-implant-supported-fixed-reconstructions/1306?recFrom=10801&recFromId=1316

### CQ19 インプラント手術後の疼痛はどのように管理するか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2021年：インプラント手術後の疼痛管理（PubMed）: https://pubmed.ncbi.nlm.nih.gov/33839939/

### CQ20 抗凝固薬・抗血小板薬を服用中の患者は一律に休薬すべきか？
- 確認範囲：PubMed公開抄録・公開全文ページの検索表示（全文吟味未実施）
- 2023年：抗凝固薬・抗血小板薬と埋入手術時の出血（PubMed）: https://pubmed.ncbi.nlm.nih.gov/35763663/
- 2025年：抗血栓療法中のインプラント埋入後出血（PubMed）: https://pubmed.ncbi.nlm.nih.gov/41503325/
- 2025年SR公開全文ページ: https://pmc.ncbi.nlm.nih.gov/articles/PMC12772935/

## Ver 1.3.2 臨床疑問30問（2026-12-09）

既存20問・必読論文100本・公式資料10件を維持。CQ21–30を追加。新規API・課金なし。既存100本から11本を紐づけ、補足3文献は外部リンクのみ。個別の指針引用関係は確認できたものに限って明記。抄録本文を確認したのはCQ21・26、CQ29はEFP推奨の該当箇所を確認。それ以外は公開抄録の検索表示を使用。全文吟味・網羅的な最新文献探索・撤回確認・専門家監修は未実施。

### CQ21 水平的骨造成ではGBRとリッジスプリットのどちらを選ぶべきか？
- 確認範囲：PubMed抄録本文（全文未確認）
- 2024年：水平的骨造成の術式比較（PubMed）: https://pubmed.ncbi.nlm.nih.gov/39161939/

### CQ22 抜歯窩保存（ARP）は行う意味があるのか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2024年：抜歯窩保存と早期埋入の比較（PubMed）: https://pubmed.ncbi.nlm.nih.gov/38850092/
- 関連RCT二次解析（PubMed・必読集未登録）: https://pubmed.ncbi.nlm.nih.gov/38105498/

### CQ23 結合組織移植などの軟組織増大は何のために行うのか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2018年：軟組織増大処置とインプラント周囲の健康（PubMed）: https://pubmed.ncbi.nlm.nih.gov/29498129/

### CQ24 骨頂レベルと骨頂下埋入はどちらがよいのか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2022年：歯槽骨頂レベルと骨頂下埋入の比較（PubMed）: https://pubmed.ncbi.nlm.nih.gov/33358610/
- 2023年分割口腔RCT（必読集未登録）: https://pubmed.ncbi.nlm.nih.gov/37259774/

### CQ25 下顎臼歯部の埋入で下歯槽神経損傷を避けるために何を確認するか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2025年：インプラント埋入と下歯槽神経損傷（PubMed）: https://pubmed.ncbi.nlm.nih.gov/40192114/
- 2018年：術前CBCTの線形計測精度（PubMed）: https://pubmed.ncbi.nlm.nih.gov/30328204/

### CQ26 経歯槽頂法と側方アプローチはどう選び分けるのか？
- 確認範囲：PubMed抄録本文（全文未確認）
- 2023年：経歯槽頂法と側方アプローチの比較（PubMed）: https://pubmed.ncbi.nlm.nih.gov/37548090/

### CQ27 プラットフォームスイッチングにはどんな意味があるのか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2021年：プラットフォームスイッチングの3年以上の成績（PubMed）: https://pubmed.ncbi.nlm.nih.gov/34698714/

### CQ28 単独インプラントの補綴物が残っていれば成功と言えるか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2012年：インプラント支持単冠の生存率と合併症（PubMed）: https://pubmed.ncbi.nlm.nih.gov/23062124/

### CQ29 インプラント周囲炎の治療後も支持療法は必要か？
- 確認範囲：EFP S3原文R5.11・R5.12該当箇所とPubMed公開抄録の検索表示（全文吟味未実施）
- 2023年：インプラント周囲炎治療後の再発・進行予防のための支持療法（PubMed）: https://pubmed.ncbi.nlm.nih.gov/37339881/
- EFP S3原文 R5.11–5.12: https://doi.org/10.1111/jcpe.13823

### CQ30 感染のある抜歯窩にも即時埋入してよいのか？
- 確認範囲：PubMed公開抄録の検索表示（全文未確認）
- 2019年：感染部位と非感染部位への即時埋入（PubMed）: https://pubmed.ncbi.nlm.nih.gov/31232386/
- 2026年スコーピングレビュー（必読集未登録）: https://pubmed.ncbi.nlm.nih.gov/42367104/

## Ver 1.3.3 臨床疑問40問（2026-12-09）

既存30問・必読論文100本・公式資料10件を維持。CQ31–40追加。既存100本から10本を紐づけ、補足文献3本を外部リンクで追加。新規API・課金なし。CQ32・33・35・37・38・40は主文献のPubMed抄録本文を確認し、CQ33・40はEFP S3原文の該当推奨も確認。他は公開抄録等の検索表示を確認。全論文の全文吟味、網羅的な最新文献探索・撤回確認・専門家監修は未実施。

### CQ31 インプラント埋入後の辺縁骨吸収はどこまで正常なのか？
- 確認範囲：公開抄録の検索表示（全文未確認）
- 2018年：インプラント周囲疾患の国際分類（PubMed）: https://pubmed.ncbi.nlm.nih.gov/29926955/
- 2018年診断定義の詳細（必読集未登録）: https://pubmed.ncbi.nlm.nih.gov/29926496/

### CQ32 上顎洞粘膜が穿孔するとインプラントの治療成績に影響するか？
- 確認範囲：2022年PubMed抄録本文・2024年公開抄録の検索表示（全文未確認）
- 2022年：上顎洞底挙上の合併症と管理（PubMed）: https://pubmed.ncbi.nlm.nih.gov/35737681/
- 2024年穿孔修復後の生存率メタ解析（必読集未登録）: https://pubmed.ncbi.nlm.nih.gov/38999315/

### CQ33 インプラント周囲炎に対する骨再建療法は有効なのか？
- 確認範囲：PubMed抄録本文・EFP S3原文R8.8–R8.9（全文吟味未実施）
- 2023年：周囲炎に対する骨再建療法（PubMed）: https://pubmed.ncbi.nlm.nih.gov/36635029/
- EFP S3原文 R8.8–R8.9: https://doi.org/10.1111/jcpe.13823

### CQ34 ジルコニアとメタルセラミックのインプラント単冠はどちらがよいか？
- 確認範囲：PubMed公開抄録・ITI公式コンセンサスの検索表示（全文未確認）
- 2018年：ジルコニア系とメタルセラミックのインプラント支持単冠（PubMed）: https://pubmed.ncbi.nlm.nih.gov/30328190/
- ITI 2018公式コンセンサス: https://academy.iti.org/academy/consensus-database/consensus-statement/-/consensus/survival-and-complication-rates-of-zirconia-ceramic-and-metal-ceramic-single-implant-supported-crowns/1804?recFrom=10801&recFromId=1803

### CQ35 天然歯の保存と抜歯後のインプラント治療はどう選択するか？
- 確認範囲：PubMed抄録本文（全文未確認）
- 2026年：天然歯の歯内療法による保存とインプラント補綴の比較（PubMed）: https://pubmed.ncbi.nlm.nih.gov/43002373/

### CQ36 上顎洞底挙上では必ず骨補填材を使用する必要があるか？
- 確認範囲：公開抄録の検索表示（全文未確認）
- 2025年：上顎洞底挙上における骨補填の有無（PubMed）: https://pubmed.ncbi.nlm.nih.gov/39859086/
- 2024年RCTメタ解析（必読集未登録）: https://pubmed.ncbi.nlm.nih.gov/38757030/

### CQ37 無歯顎では固定性全顎補綴とオーバーデンチャーのどちらがよいか？
- 確認範囲：PubMed抄録本文（全文未確認）
- 2023年：固定性全顎補綴とオーバーデンチャーの患者報告アウトカム（PubMed）: https://pubmed.ncbi.nlm.nih.gov/37750530/

### CQ38 頭頸部放射線治療歴がある患者にインプラント治療は可能か？
- 確認範囲：PubMed抄録本文（全文未確認）
- 2021年：頭頸部放射線治療後のインプラントと顎骨壊死（PubMed）: https://pubmed.ncbi.nlm.nih.gov/34401944/

### CQ39 上部構造のエマージェンスプロファイルは周囲炎と関係するか？
- 確認範囲：公開抄録の検索表示（全文未確認）
- 2023年：単独インプラントの補綴因子と周囲炎（PubMed）: https://pubmed.ncbi.nlm.nih.gov/37642348/

### CQ40 周囲炎外科治療時の化学的表面除染は標準的処置より有効か？
- 確認範囲：PubMed抄録本文・EFP S3原文R8.12（全文吟味未実施）
- 2023年：周囲炎外科治療時の化学的表面除染（PubMed）: https://pubmed.ncbi.nlm.nih.gov/36792071/
- EFP S3原文 R8.12: https://doi.org/10.1111/jcpe.13823


## Ver 1.3.4 臨床疑問50問（2026-12-09）

CQ41–50追加。旧40問・必読論文100本・公式資料10件を変更せず維持。新規API・課金なし。CQ42–45・47–48はPubMed抄録本文、CQ47はACP公式声明、CQ50はAO/AAP公式コンセンサスの該当箇所を確認。他は公開抄録等の検索表示を中心に確認。既存40問はID・必須項目・PMID参照整合性を点検（全原文の再照合、全文吟味、撤回確認、専門家監修ではない）。症例検索モードは未実装。

### CQ41 インプラントが早期に脱落する原因は何か？
- 確認範囲：公開抄録の検索表示（全文未確認）
- 2026年：早期インプラント失敗の原因分類（PubMed）: https://pubmed.ncbi.nlm.nih.gov/42414757/

### CQ42 GBR後のメンブレン露出や膿瘍は骨造成の成績に影響するか？
- 確認範囲：PubMed抄録本文（全文未吟味）
- 2022年：垂直的GBRの治癒合併症と骨増大量（PubMed）: https://pubmed.ncbi.nlm.nih.gov/35048503/

### CQ43 埋入部の粘膜の厚さは辺縁骨吸収に関係するか？
- 確認範囲：PubMed抄録本文（全文未吟味）
- 2023年：軟組織厚と辺縁骨レベル（PubMed）: https://pubmed.ncbi.nlm.nih.gov/36737243/

### CQ44 アバットメントはチタンとジルコニアのどちらがよいか？
- 確認範囲：PubMed抄録本文（全文未吟味）
- 2023年：アバットメント材料とインプラント周囲組織（PubMed）: https://pubmed.ncbi.nlm.nih.gov/37750527/

### CQ45 下顎オーバーデンチャーのインプラント本数とアタッチメントはどう選ぶか？
- 確認範囲：PubMed抄録本文（全文未吟味）
- 2022年：下顎オーバーデンチャーのアタッチメントとインプラント本数（PubMed）: https://pubmed.ncbi.nlm.nih.gov/34588403/

### CQ46 インプラントのセルフケアと専門的清掃は何を評価するか？
- 確認範囲：公開抄録の検索表示（全文未確認）・PMC抄録の検索表示
- 2024年：インプラント長期管理のセルフケアと専門的ケア（PubMed）: https://pubmed.ncbi.nlm.nih.gov/39476119/
- EFP S3ガイドライン（関連資料）: https://doi.org/10.1111/jcpe.13823

### CQ47 固定性全顎インプラント補綴は定期的に取り外す必要があるか？
- 確認範囲：PubMed抄録本文（全文未吟味）・ACP公式声明の該当箇所
- 2024年：全顎固定性補綴の取り外しと支持療法（PubMed）: https://pubmed.ncbi.nlm.nih.gov/38501398/
- ACP 2023公式声明: https://www.prosthodontics.org/about-acp/position-statement-maintenance-of-full-arch-implant-restorations/

### CQ48 周囲炎外科治療後の再発リスクは何を見て判断するか？
- 確認範囲：PubMed抄録本文（全文未吟味）
- 2020年：周囲炎外科治療後の再発・進行リスク（PubMed）: https://pubmed.ncbi.nlm.nih.gov/32870513/

### CQ49 アクセスフラップと骨切除を伴う外科治療はどちらがよいか？
- 確認範囲：公開抄録の検索表示（全文未確認）・AO/AAPコンセンサス関連箇所
- 2025年：周囲炎の非再建外科治療：アクセスフラップと骨切除（PubMed）: https://pubmed.ncbi.nlm.nih.gov/40476897/
- AO/AAP 2025コンセンサス: https://doi.org/10.1002/JPER.25-0270

### CQ50 インプラント周囲炎で撤去を検討するのはどのような場合か？
- 確認範囲：AO/AAP 2025公式コンセンサス本文の該当箇所（全文吟味未実施）
- 2025年：AO/AAP インプラント周囲疾患の予防と管理（PubMed）: https://pubmed.ncbi.nlm.nih.gov/40501397/
- AO/AAP 2025 Focused Question 5: https://doi.org/10.1002/JPER.25-0270


## Ver 1.4 症例検索（2026-12-09）
- 5番目の表示モード「症例検索」を追加。従来の検索・ガイドライン10件・必読論文100本・臨床疑問50問は維持。症例検索の検索条件・結果・ページングは従来の論文検索から独立。
- PubMed ESearch + EFetchを優先し、初回失敗時はEurope PMC REST APIへ切替。25件ずつ取得し、PMIDの重複を除去。追加取得は同一サービスを使用。失敗時には同じ検索式の直接検索リンクから確認できる。
- 13分野（単独歯欠損、多数歯欠損、無歯顎・全顎補綴、審美・上顎前歯部、即時埋入・即時荷重、骨造成・GBR、サイナスリフト、軟組織移植、全身疾患・薬剤、長期経過、失敗・合併症、撤去・リカバリー、インプラント周囲炎）と全分野、症例種類、掲載期間、言語、無料全文候補、新着／関連度順を指定可能。
- 症例報告は出版種別 Case Reports とタイトル語、症例集積・臨床技術報告は主にタイトル語で抽出。推定分類であり、漏れ・誤分類・レビュー等の混入がある。日本語キーワードは既存辞書＋症例関連語、未登録語は対応ブラウザで端末内英訳を試行。対応しない場合は外部英訳リンクと再検索。
- 無料全文フィルターはPubMedの free full text[sb]、Europe PMCの IN_PMC:y OR OPEN_ACCESS:y。両者は等価ではなく、リンク先の閲覧可否を保証しない。日本語言語フィルターは収載文献のみ。J-STAGE直接検索、画像の自動取得・転載、臨床写真付き文献の厳密な判定は未実装。
- 原文リンク・PMID・抄録・既存翻訳機能・共通の端末保存に対応。無料APIを使用（サービス側利用制限あり）。患者の個人情報は入力しない。症例報告は有効性・安全性の一般化の根拠にはならない。
- API仕様： https://pubmed.ncbi.nlm.nih.gov/help/ 、https://www.ncbi.nlm.nih.gov/books/NBK25499/ 、https://europepmc.org/RestfulWebService 。
- テスト：Node.js構文検査、ChromiumにローカルHTML/JSを読み込み模擬API応答・模擬localStorageで実操作（条件の検索式への反映、PubMed結果順・ページング、Europe PMCへの切替とページング、0件・エラー・直接検索、翻訳非対応時、共通保存、5画面の切替、既存10/100/50件の表示、幅390px）。旧app.jsの内容を完全維持した末尾追加であることを確認。環境の外部通信制限によりライブAPI、公開GitHub Pages、iPhone Safari、実際の端末内翻訳は未検証。

## Ver 1.4.1 国内誌・J-STAGE症例検索（2026-12-11）
- 症例検索に「PubMed・Europe PMC」と「国内誌・J-STAGE」の独立した切替を追加。旧検索条件・結果、公式資料10件、必読論文100本、臨床疑問50問のデータ・JSを維持。
- J-STAGE WebAPI service=3（2026-03-26 Ver.2.0仕様）を利用し、関連度順・25件ずつの取得。掲載誌（日本口腔インプラント学会誌 jsoi、日本顎顔面インプラント学会誌 jamfi、全誌）、タイトル語、発行暦年、全文検索語で絞り込み。14個の検索語候補を用意。全誌の場合は「インプラント」を全文検索条件に追加。日本語優先の書誌表示だが本文言語・症例分類・査読・無料全文は保証しない。
- Atom/XMLの名前空間を考慮し、結果ステータス・総件数・ページを検証。日本語/英語タイトル、著者、掲載誌、発行年、巻号頁、DOIを表示し、DOIまたは記事識別情報で重複を除去。DOIがない場合は公式詳細検索を案内。全文・抄録・図表は取得しない。国内結果の端末保存は未実装。
- API通信/CORS/タイムアウト等の失敗時は、条件に対応する公式詳細検索用の検索式を表示し、コピーしてJ-STAGEで検索可能（外部の実動作は未検証。APIとWeb画面の検索仕様は同一とは限らない）。公式誌トップへのリンクと書誌確認済みの国内症例3本のDOIリンクも設置。外部プロキシ・APIキー・課金サーバーなし。
- 規約確認：画面にJST/J-STAGEのクレジットと公式サイトリンクを表示し、API利用時に規約への同意を求める。J-STAGEのリンクポリシーは事前連絡を求めているため、公開前に開発者からJ-STAGEセンター（contact@jstage.jst.go.jp）へ連絡してください。商用利用の場合は有償・無償を問わず申請が必要。大量取得、本文・画像転載は行わない。
- 公式仕様：https://www.jstage.jst.go.jp/static/pages/JstageServices/TAB3/-char/ja 、https://www.jstage.jst.go.jp/static/files/ja/manual_api.pdf 、https://www.jstage.jst.go.jp/static/pages/ToolsOfSearchArticlesPage/-char/ja 、https://www.jstage.jst.go.jp/static/pages/TermsAndPolicies/ForIndividuals/-char/ja
- 国内症例の例（書誌・タイトル確認、全文評価未実施）：https://doi.org/10.11237/jsoi.39.149 、https://doi.org/10.11237/jsoi.37.186 、https://doi.org/10.11237/jsoi.24.603
- 検証：Node.js構文チェック、Chromium 390pxでHTML/JSを読み込み模擬fetch・localStorageによる操作（25+1件のページング、条件反映、DOIリンク、0件、APIエラー、通信失敗、公式検索への案内、リセット、5画面・国内/海外の切替、国内結果維持、横スクロールなし、未捕捉JS例外なし）。前版app.jsバイト列を完全維持し末尾追加。外部通信制限により実API/CORS、公式検索式の実動作、公開環境、iPhone Safariは未検証。


## Ver 1.4.2 無料全文・臨床画像候補検索（2026-12-11）
- 症例検索（海外）に通常検索、PMC無料全文、OA全文、臨床画像全種類、X線・CT、口腔内・臨床写真、術中・術式画像の7モードを追加。従来の通常検索と無料全文チェックは維持。新しい6モードはEurope PMC専用で、PMC収載（IN_PMC:y）、OA（OPEN_ACCESS:y、PMC無料全文モードを除く）、画像候補は図説明文（FIG:）の関連語をANDで追加する。通常の無料全文チェックより新モードを優先し、通信失敗時にPubMedへ条件を緩めず、同じ検索式の公式直接検索を案内する。
- 海外症例カードに全文・図表の閲覧欄を追加。PMCID、OA、PDFの書誌情報を区別し、Europe PMC・PMC・出版社への入口を表示する。PubMed結果の詳細確認時はEurope PMCのMED/PMIDを照合する。PMCIDとOAフラグが確認できる場合のみ、ボタン操作でEurope PMCのOA全文XMLを取得。図要素数と図説明文の関連語から推定した3種類の候補数を表示する。図の分類は重複あり。表・補足資料は対象外。本文・図説明文・画像の転載、画像本体のダウンロード・保存はしない。0件・取得失敗・OA未確認は画像がないという意味ではない。OAでも個別ライセンス、患者写真の利用条件は原文で確認。
- 国内J-STAGE検索・既存データ・通常論文検索は変更しない。国内誌の画像／全文自動判定は未対応。追加サーバー・APIキー不要。検索語に個人を特定できる患者情報を入力しない。
- 仕様： https://dev.europepmc.org/RestfulWebService 、https://europepmc.org/searchsyntax 、https://pmc.ncbi.nlm.nih.gov/articles/PMC4359544/ （FIG検索）、https://pmc.ncbi.nlm.nih.gov/about/copyright/ （再利用条件）。
- 検証：Node.js構文チェック、Chromium 390pxで模擬APIと模擬localStorageによる操作テスト（6新モード・通常PubMed検索、検索式、PMID照合、OAと非OA、図数・分類、0件・XML不正・通信失敗、追加取得・重複除去、リセット、国内/海外・5画面切替、既存10/100/50件表示、横スクロールなし）。実APIは環境のDNS制限で通信不可。ライブAPI・実際の画像付き症例の検索精度、公開環境、iPhone Safariは未確認。

## Ver 1.4.2.1 国内症例検索の通信回避修正（2026-12-11）
- 実機で国内誌検索の `Load failed` が報告された。CORS等が疑われるが原因は未確定。
- 標準操作は公式詳細検索へのGET遷移（freeTextに検索式を指定）。公式画面で検索を実行する。反映されない場合は検索式のコピー・貼り付けで続行できる。APIや外部プロキシは不要。
- タイトル語の初期値を「例」から「症例」に変更。1文字検索に関する公式ヘルプの注意に対応。
- 従来のアプリ内API検索は明示的な試験機能に移動。利用規約への同意が必要。通信失敗時は公式検索に案内。
- 公式ヘルプ: https://www.jstage.jst.go.jp/static/pages/ToolsOfSearchArticlesPage/-char/ja
- 公式APIの利用条件: https://www.jstage.jst.go.jp/static/pages/JstageServices/TAB3/-char/ja
- ライブ通信、実機Safari、公式サイトで複合式を受け取った後の検索実行は未検証。公式画面への遷移と検索式生成を模擬環境で確認する。
- 海外症例検索、全文・図表機能、必読論文100本、臨床疑問50問、ガイドライン10件は変更しない。


## Ver 1.4.3 初心者向け厳選症例集（2026-12-11）
- 症例検索内の第3タブとして手動選定20文献を追加。8分野、基本／応用、確認範囲、PMCID・日英検索。
- PMC本文の一部を直接取得・確認できた6文献と、本文・図関連記述の検索表示を確認した14文献を区別。画像そのものの目視確認・全文精読・撤回の網羅確認は未実施。画像・全文・図説明の転載はしない。
- 学習ポイントは原著を読むための問いであり、症例記載が全項目確認済みという意味ではない。優先度は学習順のみ。特殊術式を推奨しない。
- 既存のJ-STAGE公式検索優先修正、海外検索、既存資料・必読論文・CQを維持。新規API通信・依存ライブラリなし。
- 文献の出典（PMC公開全文ページ、書誌の確認は原著で）：
  - PMC11707788: Dental implant in esthetic zone: A case report — https://pmc.ncbi.nlm.nih.gov/articles/PMC11707788/ (本文一部直接確認)
  - PMC3654637: Early Loading of Single-Piece Implant for Partially Edentulous Posterior Arch: A Prospective One-Year Case Report — https://pmc.ncbi.nlm.nih.gov/articles/PMC3654637/ (検索表示の抜粋)
  - PMC11702415: Management of Single Tooth Replacement in the Esthetic Region Using Immediate Implant Placement: A Case Report — https://pmc.ncbi.nlm.nih.gov/articles/PMC11702415/ (検索表示の抜粋)
  - PMC12610018: Immediate Implant Placement and Provisionalization Without Guided Bone Regeneration or Connective Tissue Grafting: A Case Report — https://pmc.ncbi.nlm.nih.gov/articles/PMC12610018/ (検索表示の抜粋)
  - PMC4672858: Immediate Implant Placement in Anterior Aesthetic Region and Assessment using Cone-Beam Computed Tomography Scan Technology — https://pmc.ncbi.nlm.nih.gov/articles/PMC4672858/ (検索表示の抜粋)
  - PMC13118153: Digitally milled multifunctional guide for immediate anterior implant placement and provisionalization — https://pmc.ncbi.nlm.nih.gov/articles/PMC13118153/ (本文一部直接確認)
  - PMC12522830: Immediate implant placement for single failed maxillary anterior teeth after trauma: a case-series study — https://pmc.ncbi.nlm.nih.gov/articles/PMC12522830/ (本文一部直接確認)
  - PMC10973403: Dental implant placement with simultaneous localized ridge augmentation using L-shaped titanium mesh in the esthetic zone: a case report — https://pmc.ncbi.nlm.nih.gov/articles/PMC10973403/ (検索表示の抜粋)
  - PMC6031760: Guided bone regeneration using K-incision technique — https://pmc.ncbi.nlm.nih.gov/articles/PMC6031760/ (検索表示の抜粋)
  - PMC13547594: Posterior Maxillary Implant Rehabilitation Using Staged Ridge Preservation and Soft‐Tissue Augmentation: A 2‐Year Case Report — https://pmc.ncbi.nlm.nih.gov/articles/PMC13547594/ (検索表示の抜粋)
  - PMC13291792: Tooth Implantation Following Socket Preservation Using Diode Laser Treatment Combined With “Hood” Closure Technique: A Case Report — https://pmc.ncbi.nlm.nih.gov/articles/PMC13291792/ (検索表示の抜粋)
  - PMC5748318: Sinus Floor Elevation with Modified Crestal Approach and Single Loaded Short Implants: A Case Report with 4 Years of Follow-Up — https://pmc.ncbi.nlm.nih.gov/articles/PMC5748318/ (検索表示の抜粋)
  - PMC13354355: A two-stage lateral sinus lift with Alb-PRF gel: enhancing bone regeneration – a case report — https://pmc.ncbi.nlm.nih.gov/articles/PMC13354355/ (検索表示の抜粋)
  - PMC12736698: An inverted partially epithelialized connective tissue graft around dental implants: A report of three cases — https://pmc.ncbi.nlm.nih.gov/articles/PMC12736698/ (検索表示の抜粋)
  - PMC11364582: A novel implant placement technique using a three‐dimensionally printed duplicate denture for implant‐supported overdenture in patients with severe residual ridge resorption: A case report — https://pmc.ncbi.nlm.nih.gov/articles/PMC11364582/ (本文一部直接確認)
  - PMC5159894: Full digital workflow for implant-prosthetic rehabilitations: a case report — https://pmc.ncbi.nlm.nih.gov/articles/PMC5159894/ (本文一部直接確認)
  - PMC8998896: An Integrated Fully Digital Prosthetic Workflow for the Immediate Full-Arch Restoration of Edentulous Patients—A Case Report — https://pmc.ncbi.nlm.nih.gov/articles/PMC8998896/ (検索表示の抜粋)
  - PMC12721729: Full‐Arch Implant Rehabilitation Integrating Mandibular Movement Records Using Complete Digital Workflows: A Case Report — https://pmc.ncbi.nlm.nih.gov/articles/PMC12721729/ (本文一部直接確認)
  - PMC9233610: Full Digital Workflow in the Esthetic Dental Restoration — https://pmc.ncbi.nlm.nih.gov/articles/PMC9233610/ (検索表示の抜粋)
  - PMC12049668: Dental Implant Treatment With Guided Bone Regeneration in a Patient With Active Crohn’s Disease Under Long-Term Immunosuppressive and Anti-inflammatory Therapy — https://pmc.ncbi.nlm.nih.gov/articles/PMC12049668/ (検索表示の抜粋)
