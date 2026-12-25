# 05. デプロイ・公開計画(Vercel)

ホスティングは **Vercel** に確定(2026-07 ヒアリング)。期限制約なし・品質優先。

## 環境構成

| 環境 | ブランチ | URL |
|------|---------|-----|
| Production | `main` | `https://bug-fix.org/siid`(Cloudflare Worker が Vercel デプロイの `/siid/*` をリバースプロキシする。[06_migration.md](./06_migration.md) 参照。Vercel へのカスタムドメイン割り当ては不要) |
| Staging / Preview | `develop`(デフォルトブランチ)・各 feature ブランチ / PR | Vercel が自動発行 |

> **Production = `main`**(2026-08 変更)。従来は「ブランチ数を増やさない」ため `develop` = Production としていたが、公開後は develop へのマージがそのまま本番反映となり、検証を挟めない。`main` を置くことで「develop で統合・検証 → リリース時に develop → main の PR をマージして本番反映」というリリースゲートを設ける。日常の feature PR のマージ先は従来どおり `develop` のままで変わらない。
>
> Worker は Vercel の既定 URL(`https://siid-web-theta.vercel.app`)を叩き、この URL は常に最新の **Production デプロイ**(= `main`)を指す。したがって develop へのマージは本番サイトに影響しない。

## セットアップ手順(M3 で実施)

1. Vercel アカウントに GitHub リポジトリ `seito-developer/siid-web` を Import
2. Framework Preset: Next.js(設定は自動検出)
3. **Production Branch を `main` に設定**(Settings → Git。既定では GitHub のデフォルトブランチ `develop` が選ばれるため必ず変更する)
4. Environment Variables に計測タグ ID と microCMS の接続情報を登録(下記「計測タグ(アナリティクス)」「microCMS(SiiD BLOG 連携)」参照)
5. PR ごとの Preview Deploy を有効化 → 以降の PR はプレビュー URL で動作確認できる
6. 本番ドメインの割り当ては**不要**(Cloudflare Worker が Vercel の既定 URL `https://siid-web-theta.vercel.app/siid/*` をプロキシする方式のため。[06_migration.md](./06_migration.md) §3)
7. `next.config.ts` の `remotePatterns`(`images.microcms-assets.io` / `img.youtube.com`)が本番でも機能することを確認

### vercel.app 直 URL の検索インデックス対策

Vercel の既定 URL(`*.vercel.app`)は公開されるため、本番(`bug-fix.org/siid`)との重複インデックスを防ぐ必要がある。対策は二重:

- 全ページの canonical が `SITE_URL`(= `https://bug-fix.org/siid`)起点で出力される(Issue #36)
- `next.config.ts` の `headers()` で、Host が `*.vercel.app` のリクエストに `X-Robots-Tag: noindex` を付与(Issue #14)

**注意(Worker 側の必須対応)**: Vercel にカスタムドメインを割り当てないため、Cloudflare Worker のプロキシ fetch も Host は `*.vercel.app` となり、**本番向けレスポンスにもこのヘッダーが付く**。Worker は `bug-fix.org` へ中継する応答から `X-Robots-Tag` を必ず除去すること([06_migration.md](./06_migration.md) §3.2、Issue #47 の実装要件)。除去し忘れると本番サイト全体が noindex になる。

## microCMS(SiiD BLOG 連携)

TOP の News(「コラム」記事)と卒業生の進路(「受講生様インタビュー」記事。TOP スライダー・`/career-path`)は、ビルド時・ISR 再検証時にサーバー側で microCMS から取得する(`src/lib/getNews.ts` / `getInterviews.ts`)。

| 環境変数 | 値 |
|---|---|
| `MICROCMS_SERVICE_DOMAIN` | `https://XXXX.microcms.io` の XXXX |
| `MICROCMS_API_KEY` | 読み取り(GET)用 API キー |

- いずれもサーバー専用(`NEXT_PUBLIC_` を付けない)。値は microCMS 管理画面から取得する。
- **Production と Preview の両方にチェックを入れる。** Preview に無いと、`develop` や PR のプレビューで News が空になり、`/career-path` が「インタビュー記事を読み込めませんでした」になる(2026-09-11、PR #78 のプレビューで発生)。リリース前の検証がプレビューで行えなくなるため必須。
- 環境変数の追加・変更は**既存デプロイには反映されない**。追加後は該当デプロイを Redeploy する。

## 計測タグ(アナリティクス)

現行サイト(https://bug-fix.org/siid)の計測タグを**全て**引き継いだ(Issue #19)うえで、公開後に棚卸しして不要なタグを外した(Issue #90、2026-09-18)。ID は `NEXT_PUBLIC_*` 環境変数で管理し、`src/components/Analytics/`(`Analytics` / `GtmNoScript` / `analyticsConfig`)が両ルートレイアウトで出力する。ローカルは `.env.local`、本番は Vercel の Environment Variables に同名で登録する(`.env.example` 参照)。

| 種別 | ツール | 環境変数 | 値 |
|------|--------|----------|-----|
| Google Analytics | GA4(gtag.js) | `NEXT_PUBLIC_GA_ID` | `G-54L1JQ7Q7V` |
| Google Tag Manager | GTM(複数コンテナ・カンマ区切り) | `NEXT_PUBLIC_GTM_IDS` | `GTM-58D75LLL` |
| CX / 行動計測・ヒートマップ | KARTE | `NEXT_PUBLIC_KARTE_ID` | `81f5dc95580fe42385d93c4da40b387e` |
| 広告計測 | OpenAI Ads ピクセル | `NEXT_PUBLIC_OPENAI_ADS_PIXEL_ID` | `DNSeeLpdRTGGyfec5wUced` |
| アフィリエイト計測 | もしもアフィリエイト | なし(公開値のため `src/components/Analytics/moshimoConfig.ts` に定数で保持) | `p_id=7443` / `pc_id=21468`。`/lp-career` と `/lp-career/complete` のみ(下記) |

> 現行サイトでは同一 GTM コンテナが重複読み込みされていたため、新サイトではコンテナごとに 1 回に集約した。OpenAI Ads の `__bugfixTrackOpenAIAds` は基盤ピクセルのみ移植し、旧サイト固有のボタンイベント計測は新サイトの DOM に合わせて別途配線が必要。Search Console の登録要否は別途ユーザー確認。

### もしもアフィリエイト(Issue #167、2026-12-08)

旧サイト(bugfix-corp リポジトリ)にあったタグを、契約再開に伴い lp-career に限定して復元した。

| ページ | タグ | 実装 |
|------|------|------|
| `/lp-career` | LP タグ `https://r.moshimo.com/af/r/maftag.js` | `MoshimoLpTag` が初期HTMLに `<script async>` を1件出力する。画像の読み込み完了を待たずに取得を開始する（Issue #174） |
| `/lp-career/complete` | 成果タグ `https://r.moshimo.com/af/r/result.js?p_id=7443&pc_id=21468&m_v=<eventUid>` | `MoshimoConversionTag`(クライアントで URL の `eventUid` を読み、`id="msmaf"` の script を挿入) |

- 他のページ(`/counseling-complete` を含む)には出力しない(オーナー指定)
- `m_v` は Jicoo が予約完了後の転送先 URL に付ける `eventUid`(旧サイトと同じ方式)。Jicoo の転送設定でパラメータ付与を切っていると `m_v` は空で送られる
- lp-career の Cookie 同意(07 §13.4)は Google Consent Mode のみで、KARTE・OpenAI Ads と同様にこのタグも同意の有無に関係なく読み込む
- 経緯: 旧サイトでは 2026-03 に成果タグ(`/siid/counseling-complete`)と全ページの LP タグを追加。LP タグは 2026-06 に「未使用」として、成果タグは 2026-07-23 に「契約終了」として削除されていた

### 棚卸しの結果(Issue #90、2026-09-18)

GTM コンテナの中身は公開されている `https://www.googletagmanager.com/gtm.js?id=<ID>` を取得して確認した。

| タグ | 中身 | 判断 |
|------|------|------|
| `GTM-58D75LLL` | Google 広告 `AW-17375225426` の Google タグと CV タグ。リスティング運用コンサルの管理 | 残す |
| `GTM-PCDDS7MV` | タグ・トリガーとも 0 件の空コンテナ | 削除(env から外す) |
| `GTM-NWT5NTNS` | Meta Pixel `1536990024347464`。発火条件が旧 URL `/siid/lp-1/`・`/siid/counseling-complete-lp-1/` のみで、リダイレクト後は一度も発火しない | 削除(env から外す) |
| UserHeat | ヒートマップ。利用していない(ヒートマップは KARTE を使う。オーナー判断) | 削除(コードごと除去) |
| KARTE | ヒートマップ等の行動計測。利用中 | 残す |
| OpenAI Ads | 予約完了の CV 計測(`TrackOpenAiAdsConversion`) | 残す |

- 本番に出ている 2 つめの GA4 `G-LY4G9KRKV9` は GTM に直接入っているのではなく、`AW-17375225426` の Google タグに連携先として同梱されている GA4。`G-54L1JQ7Q7V` とは別プロパティのため同一プロパティ内の二重計測ではない
- `GTM-58D75LLL` 内の CV タグのうち、旧 URL `/siid/counseling-complete-lp-1/` の表示(ラベル `ow0nCOOL…`)と `#cta` リンククリック(ラベル `7U_oCN2e…`)の 2 本は、該当 URL・リンクが存在せず発火しない。GTM 管理画面での削除が必要(コード側では消せない)

## SEO 実装(Issue #36)

現行サイトへの SEO コンサル指摘のうち本リポジトリに該当する項目を Issue #36 で対応済み。

- **サイト URL**: `NEXT_PUBLIC_SITE_URL`(未設定時は `https://bug-fix.org/siid`)を `src/constants/meta.ts` の `SITE_URL` で参照。canonical・OGP・sitemap の絶対 URL 生成に使用
- **metadata**: `buildPageMetadata()`(`src/constants/meta.ts`)が title / description / canonical / openGraph / twitter を一括生成。全ページで使用。サンクスページ(`/counseling-complete`・`/lp-career/complete`)は noindex
- **OGP 画像**: `public/ogp.png`(1200×630、Figma 4265:8754)。favicon は `src/app/favicon.ico`(16/32/48px、Figma 4265:8761)、apple-touch-icon は `src/app/apple-icon.png`(180px、Figma 4265:8766、Next.js のファイル規約で自動配線)
- **sitemap**: `src/app/sitemap.ts`(`/sitemap.xml`)。GSC には sitemap URL を直接送信する。**robots.txt はドメインルート(bug-fix.org)でのみ有効なため本リポジトリでは実装せず、別プロジェクト(現行サイト側)で対応する**(PR #37 レビューでの決定)
- **構造化データ**: TOP に Organization の JSON-LD(`src/components/JsonLd/JsonLd.tsx`)。パンくずを表示する下層ページには BreadcrumbList を `src/components/Breadcrumb/Breadcrumb.tsx` が自動出力する(Issue #97)。ページ側での追加作業は不要で、`BreadcrumbProps[]` の `url` がそのまま `SITE_URL` 起点の絶対 URL(`absoluteUrl()`)になる。`/lp-career` は独立 LP のため `LpCareer/StructuredData` が別途 `@graph` を出力する
- **画像**: 300KB 超の PNG/JPG を WebP 化(`courses/langs/` はディレクトリごと変換)。意味のある画像の空 alt を解消(装飾 SVG は空 alt を維持)。~~**例外**: `strengthcard/*.png` は APNG のため WebP 変換対象外~~ → **2026-09-15 変更(Issue #94)**: `strengthcard/*.png`(6 枚・計 5.9MB、最大 2.6MB)は**アニメーション WebP へ変換**して計 1.28MB にした(-79%)。`next/image` はアニメーション画像を最適化せず素通しするため、1080px の原寸がそのまま配信されていた。実際の表示は PC 180px / SP 100px のため 400px へ縮小し、30fps のものは 15fps に間引いている。変換は `scripts/apng-to-webp.mjs`(ffmpeg でフレーム展開 → libwebp の img2webp で組み立て。APNG のフレームごとの表示時間を引き継ぐ)

## title / description の方針(2026-09-15・Issue #96)

SEO コンサルのレポート No.1(title・description の重複)はリニューアルで解消済みだが、別途 title が長すぎる問題があった(44〜51 字)。日本語の検索結果に出るのは全角 30 字前後のため、次の方針に統一した。

- **サイト名(`commonTitle`)は `AIプログラミングスクール SiiD`(18 字)。** 従来は `ITエンジニア転職 × 生成AI特化のプログラミングスクール - SiiD`(32 字)で、これだけで表示枠を使い切っていた
- title は `{ページ名} | {サイト名}` で**全角 32 字以内**。`pages.<key>.name.ja` から自動生成される。`name.ja` はナビ・パンくず・見出しでも使うため、title だけ変えたい場合は **`metaTitle` を足す**(`service` → サービス紹介、`community` → コミュニティ)
- **TOP は例外**。オーナー指定で `AIプログラミングスクール SiiD | キャリアアップやAI/ITエンジニアへの転職は我々にお任せを。`(52 字)。検索結果では後半が切れるが、ブランド名とカテゴリが先頭にあるため意味は通る
- description は**全角 70〜120 字**で、`pages.<key>.description` の**1 つだけ**を画面表示と meta の両方に使う(Issue #112)。画面用と SEO 用を分ける `metaDescription` は廃止した。ページを開いている訪問者は説明文をほとんど読まないため、**検索結果で効く文面を優先する**
- **この長さの description に `<br />` を入れない**(Issue #115)。`Headline` の説明文は折り返し前提の幅しかなく、自動折り返しに強制改行が重なると「と、」「ます。」のような 2〜3 文字だけの行ができる。`<br />` が有効なのは 404・予約完了ページのような**短い 2 行のコピー**だけ
- `commonTitle` は 404 の title・`manifest.ts` の `name`・`JsonLd` の `alternateName` でも使う。短縮によりいずれも自然な値になった

---

## 見出し構造(2026-09-15・Issue #95)

SEO コンサルのレポート No.14(本文の章見出しに h1)と同種の問題が本体側にもあったため、次の方針に統一した。

- **h1 は 1 ページに 1 つ。日本語でページ内容を表す。**
  - 下層ページ: `Headline` の**日本語**(`subTitle`)が h1。英語(`title`)は飾りのラベルなので `span`
  - TOP: FV の**サブコピー**が h1(`SiiDは、共に人生を切り開くプログラミングスクール`。2026-09-15 オーナー判断)。SVG でテキストとして読めないため、同じ文言を視覚的非表示で入れ、SVG 側は `aria-hidden` で装飾扱いにしている。メインコピー(`人生を切り開く、〜`)は装飾のまま
- セクション見出しは h2 以下。`News` の `</ News >` は h2
- **タグを入れ替えても見た目を変えないこと。** 入れ替えで行ボックスが変わるため、`Headline__SubTitle` は `display: inline`、`Headline__Title` は `display: block` を明示している(この指定を外すと下層ページの高さが 6px ずれる)

---

## 公開前チェックリスト

- [x] OGP 画像 / favicon / apple-touch-icon の設定(Figma 4265:8754 / 4265:8761 / 4265:8766 から書き出し)(Issue #36)
- [x] `metadata`(title / description / OGP)が全ページ設定済み(Issue #36)
- [x] 404 ページ実装済み(`src/app/not-found.tsx` + `(Main)/[...notFound]`)
- [x] ナビ・フッターの全リンクが 404 にならない(現ナビは実装済みページのみ参照。コース系リンクは `/` へのプレースホルダー)
- [x] Lighthouse(モバイル)→ 下の「Lighthouse の目標値(2026-09-17 改定)」を参照。**Performance 80+ は目標から外し、Accessibility は TOP のみ 90+ を必須とする**
- [x] 検索インデックス方針: noindex 期間は設けず、公開と同時に index 可とした(2026-09-15)
- [x] 計測タグの環境変数を Vercel に登録済み。本番 HTML に GA4・GTM 3 本・UserHeat・KARTE・OpenAI Ads がすべて出力されることを確認(2026-09-15)。その後 Issue #90 で GTM 2 本と UserHeat を削除
- [x] Google Search Console: `bug-fix.org` のプロパティは既存(運用中)。`https://bug-fix.org/siid/sitemap.xml` を送信し「成功しました / 検出されたページ数 12」を確認(2026-09-15)。公開 1〜2 週間後に「ページ(インデックス作成)」で 404 の急増が無いか確認すること

## Lighthouse の目標値(2026-09-17 改定)

当初は「Performance 80+ / Accessibility 90+」を公開前チェックの目標にしていたが、オーナー判断で次のとおり見直した。

### Performance 80+ は目標から外す

LCP の対象要素はオープニング演出のテキスト(`Opening__Tagline`)で、内訳は TTFB 7% / レンダリング遅延 93%。
**演出を残すかぎり LCP は構造的に下がらない**。演出はブランド体験として維持すると決めたため(2026-09-17)、
80+ は達成条件にしない。代わりに「転送量を減らす」「サードパーティを増やさない」を継続的な指標とする。

計測値の推移(モバイル・3 回の中央値):

| 時点 | 本番 | ローカル本番ビルド(計測タグなし) |
|---|---:|---:|
| 2026-09-15(公開時) | 47 | - |
| 2026-09-17(#100 フォント対応後) | 48 | main 62 → develop 72 |

本番と localhost で差が出るのは、ローカルには計測タグの環境変数が無いため。
**サードパーティの計測タグだけで 973KB・14 ポイントぶん**落ちている(GTM 828KB / KARTE 91KB ほか)。
ここは Issue #90(計測タグの棚卸し)の判断待ち。

なお Lighthouse を localhost で回すと測定ブレが大きい(同じビルドで 53〜72)。
**比較は必ず同一セッション内で before / after を測ること。**

### Accessibility は TOP のみ 90+ を必須とする

TOP は Issue #84 で 82 → 100 にした。下層ページは 91〜97 で残っているが、
指摘の大半(38 件中 30 件前後)は**ブランド色 `--main`(#567eb4)そのもの**に起因する。

| パターン | コントラスト | 必要 |
|---|---:|---:|
| `#567eb4` の文字 on 白 | 4.16:1 | 4.5:1 |
| 白抜き文字 on `#567eb4` の背景 | 4.16:1 | 4.5:1 |
| `#567eb4` の文字 on `#f1f1f1` | 3.68:1 | 4.5:1 |

すべて通すにはブランド色を暗くする必要があり、サイト全体の印象が変わる。
**オーナー判断でブランド色は変更しない(2026-09-17)**ため、下層ページの 100 は目指さない。
小さい文字に限っては `--main-text`(#4e77af)を使って個別に解消する。

## 未確定事項

- 計測タグ(GTM 3 コンテナ・KARTE)の要否。Performance に 14 ポイント効くが、事業側の確認が要る(Issue #90)

> 本番ドメインは `https://bug-fix.org/siid`(Cloudflare Worker プロキシ方式)で確定済み。旧 URL からのリダイレクトは [06_migration.md](./06_migration.md) §4(Issue #48)で扱う。

---

## フォント配信(2026-09-16・Issue #100)

日本語(Noto Sans JP)は **next/font を使わず、自前サブセットを配信する**。next/font 経由だと
Google Fonts の unicode-range 分割(124 チャンク)で TOP が 801KB を取得していたため。

```
scripts/fonts/
├── subset-noto-sans-jp.sh   # 実行するとサブセットと CSS を生成する
├── build-charsets.py        # site.txt → core.txt / ext.txt
├── build-css.py             # charsets → src/styles/noto-sans-jp.css(@font-face)
├── collect-charset.mjs      # 実ページから収録文字を採取(--collect のとき)
└── charsets/
    ├── site.txt             # サイトに出ている文字(採取結果。これだけが入力)
    ├── core.txt             # site + ASCII + JIS X 0208 非漢字(生成物)
    └── ext.txt              # JIS X 0208 第1水準のうち core に無いもの(生成物)
```

**2 段構成にしている理由。** JIS 第1水準(3,601 字)を 1 ファイルにまとめると 2 ウェイトで
1,042KB になり、**現状の 801KB より悪化する**(実測)。そこで常に読む core と、珍しい漢字が
出たときだけ unicode-range 経由で取得される ext に分けた。

| 段 | 収録 | 2 ウェイト計 | 読み込み |
|---|---|---:|---|
| core | 1,181 字(サイトに出ている文字 + かな・記号) | 237KB | 常に(preload あり) |
| ext | 2,420 字(JIS 第1水準の残り) | 677KB | 該当文字が出たときだけ |

microCMS の記事タイトルに第1水準の外(人名用漢字など)が出た場合は
`'Hiragino Sans'` 以降のシステムフォントへフォールバックする。

**収録文字の入力は 2 つある。**

1. `src/` のソースにある日本語(コメントを除く)。`scripts/fonts/source-chars.mjs` が抽出し、
   **スクリプトを実行するたび自動で取り込まれる**
2. `charsets/site.txt`。`--collect` で実ページを巡回したときだけ更新される。microCMS の
   記事タイトルなど、ソースに無い文言を拾うためのもの

```bash
npm run check:fonts                              # 収録漏れの検査(コミット前に実行)
./scripts/fonts/subset-noto-sans-jp.sh           # src/ から作り直す
MAIN_FONT_URL=http://localhost:3005/siid \
  ./scripts/fonts/subset-noto-sans-jp.sh --collect  # 実ページも巡回して作り直す
```

`src/styles/noto-sans-jp.css` と `public/fonts/noto-sans-jp/` は生成物なので手で編集しない。

**漏れると 2 倍になる。** TOP 刷新(#120)で 13 字、文言修正(#124〜#126)で 28 字が漏れ、
TOP のフォント転送量が 360KB → 1,007KB になっていた(Issue #127 / #132)。表示は崩れない
(`ext` が肩代わりする)ぶん気付きにくいため、`npm run check:fonts` で検査する。
