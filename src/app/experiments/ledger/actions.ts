"use server";

import { revalidatePath } from "next/cache";
import { addEntry } from "@/lib/entries";
import { CATEGORIES } from "./categories";

// 追加中に別のタブから押されても、重ねて追加しないよう、1プロセスの中で追加中かを覚えておく
const g = globalThis as unknown as { __ledgerSeeding?: boolean };

/** 家計簿のデータを100件追加する（書き込みは4回/秒なので約25秒かかる） */
export async function seed100(): Promise<void> {
  if (g.__ledgerSeeding) return;
  g.__ledgerSeeding = true;
  try {
    for (let i = 0; i < 100; i++) {
      const title = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
      const amount = (Math.floor(Math.random() * 50) + 1) * 100;
      await addEntry({ kind: "ledger", title, amount });
    }
  } finally {
    g.__ledgerSeeding = false;
  }
  revalidatePath("/experiments/ledger");
}
