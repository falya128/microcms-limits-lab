"use server";

import { addLike, isTestRunning, readTotal } from "./counters";

export type LikeState = { likes: number; error?: string };

/** 押した直後のいいね数を返す */
export async function like(prev: LikeState): Promise<LikeState> {
  // 比較テストは前後の差で結果を出すので、テスト中のいいねは受け付けない
  if (isTestRunning()) {
    return { likes: prev.likes, error: "比較テストの実行中です。終わってから押してください" };
  }
  try {
    await addLike();
  } catch (e) {
    console.error("like failed", e);
    return { likes: prev.likes, error: "いいねに失敗しました。時間をおいて試してください" };
  }
  try {
    return { likes: await readTotal() };
  } catch (e) {
    console.error("like read failed", e);
    return { likes: prev.likes, error: "いいねは登録しましたが、最新の数を取得できませんでした" };
  }
}
