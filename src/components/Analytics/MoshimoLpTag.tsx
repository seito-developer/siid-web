import Script from 'next/script';

import { MOSHIMO_LP_TAG_SRC } from './moshimoConfig';

/**
 * もしもアフィリエイトの LP タグ（Issue #167）。
 * 広告流入先の /lp-career にだけ置く。
 * LP は LCP が重い（docs/spec/07_lp-career-renewal.md）ため、FV の取得と帯域を
 * 取り合わないよう lazyOnload で読み込む（流入時の URL はそのまま残るので計測には影響しない）。
 */
export default function MoshimoLpTag() {
  return <Script id="moshimo-lp-tag" strategy="lazyOnload" src={MOSHIMO_LP_TAG_SRC} />;
}
