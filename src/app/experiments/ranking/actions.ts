"use server";

import { revalidatePath } from "next/cache";
import { addEntry, listPage } from "@/lib/entries";
import { PLAYERS } from "./config";

// 登録中にもう一度押されても二重に登録しないよう、1プロセスの中で登録中かを覚えておく
const g = globalThis as unknown as { __rankingSeeding?: boolean };

/**
 * 同点を含む8人分のスコアを登録する。すでに登録されている人は飛ばす。
 * 途中で失敗して一部だけ残っても、もう一度押せば足りない人の分だけを PLAYERS の順で追加する
 */
export async function seedPlayers(): Promise<void> {
  if (g.__rankingSeeding) return;
  g.__rankingSeeding = true;
  try {
    const res = await listPage("ranking", 0, { fields: "title" });
    const existing = new Set(res.contents.map((e) => e.title));
    for (const [title, amount] of PLAYERS) {
      if (existing.has(title)) continue;
      await addEntry({ kind: "ranking", title, amount });
    }
  } finally {
    g.__rankingSeeding = false;
  }
  revalidatePath("/experiments/ranking");
}
