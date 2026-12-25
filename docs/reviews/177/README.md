# #177 lp-career の Cookie 同意バナーを廃止する

ローカル（`next dev`）で、Cookie 未同意の状態を撮影。

| ファイル | 画面 |
|---|---|
| before-fv.png | 変更前・SP 375×740 の最初の画面。バナーが FV の予約ボタンを覆う |
| after-fv.png | 変更後・同じ画面。バナーが無く、予約ボタンが見える |

ほかに確認したこと：`/siid/lp-career` の HTML に、同意の保存キー（`lp-career-cookie-consent`）と Consent Mode の既定値（`consent','default'`）が出力されていないこと。`/siid/lp-career/complete` が 200 で表示されること。
