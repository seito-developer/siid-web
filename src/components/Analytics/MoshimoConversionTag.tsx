'use client';

import { useEffect } from 'react';

import { buildMoshimoResultTagSrc } from './moshimoConfig';

// もしもアフィリエイト側がこの id でタグを識別するため、旧サイトと同じ値にする。
const SCRIPT_ID = 'msmaf';

/**
 * もしもアフィリエイトの成果タグ（Issue #167）。/lp-career/complete にだけ置く。
 *
 * 旧サイトと同じく、Jicoo が予約完了後の転送先 URL に付ける `eventUid` を
 * m_v（注文番号）として渡す。静的ページのためクエリはクライアント側で読む。
 * Jicoo の転送設定でパラメータ付与を切っていると `eventUid` が付かず、m_v は空になる
 * （成果自体は計上されるが、もしも側で予約単位の突合はできない）。
 */
export default function MoshimoConversionTag() {
  useEffect(() => {
    // 開発時の二重マウントや再描画で成果を二重に送らない。
    if (document.getElementById(SCRIPT_ID)) {
      return;
    }
    const eventUid = new URLSearchParams(window.location.search).get('eventUid') ?? '';
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = buildMoshimoResultTagSrc(eventUid);
    script.async = true;
    document.body.appendChild(script);
  }, []);

  return null;
}
