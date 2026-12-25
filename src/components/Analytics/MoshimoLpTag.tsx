import { MOSHIMO_LP_TAG_SRC } from './moshimoConfig';

/**
 * /lp-career の初期HTMLにタグを出力し、画像の読み込み完了を待たずに
 * もしもアフィリエイトの流入情報を記録する（Issue #174）。
 */
export default function MoshimoLpTag() {
  return <script id="moshimo-lp-tag" src={MOSHIMO_LP_TAG_SRC} async />;
}
