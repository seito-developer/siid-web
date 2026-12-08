/**
 * もしもアフィリエイトの計測タグ設定（Issue #167）。
 *
 * 旧サイト（bug-fix.org/siid）で使っていた ID をそのまま使う。
 * 2026-07 に契約終了で旧サイトから削除し、契約再開に伴い lp-career に復元した。
 * ID はタグ URL にそのまま載る公開値のため、環境変数にせず定数で持つ。
 */
export const MOSHIMO_PROMOTION_ID = '7443';
export const MOSHIMO_PROMOTION_CONTENT_ID = '21468';

/** LP タグ（流入時に読み込む） */
export const MOSHIMO_LP_TAG_SRC = 'https://r.moshimo.com/af/r/maftag.js';

/** 成果タグ（予約完了時に読み込む）。m_v には注文番号相当の値を渡す */
export function buildMoshimoResultTagSrc(orderId: string): string {
  const params = new URLSearchParams({
    p_id: MOSHIMO_PROMOTION_ID,
    pc_id: MOSHIMO_PROMOTION_CONTENT_ID,
    m_v: orderId,
  });
  return `https://r.moshimo.com/af/r/result.js?${params.toString()}`;
}
