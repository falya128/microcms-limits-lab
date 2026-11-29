"use server";

import { revalidatePath } from "next/cache";
import { getClient } from "@/lib/microcms";
import { throttledWrite } from "@/lib/write-throttle";
import { CHOICES } from "./choices";

export type VoteState = { message: string; ok: boolean } | null;

/** 投票1回 = votes に1件POST。PATCHで足し込まないので同時投票でも数え漏れない。 */
export async function vote(_prev: VoteState, formData: FormData): Promise<VoteState> {
  const choice = String(formData.get("choice") ?? "");
  if (!(CHOICES as readonly string[]).includes(choice)) {
    return { ok: false, message: "選択肢を選んでください" };
  }
  try {
    // セレクトフィールドへの書き込みは文字列の配列
    await throttledWrite(() =>
      getClient().create({ endpoint: "votes", content: { choice: [choice] } }),
    );
  } catch (e) {
    console.error("vote failed", e);
    return { ok: false, message: "投票に失敗しました。時間をおいて試してください" };
  }
  revalidatePath("/experiments/poll");
  return { ok: true, message: `「${choice}」に投票しました` };
}
