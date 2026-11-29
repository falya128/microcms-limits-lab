"use server";

import { revalidatePath } from "next/cache";
import { PEOPLE } from "./config";
import {
  addLike,
  batchSettled,
  endTest,
  hitBatch,
  hitNaive,
  readTotal,
  startTest,
  type Method,
} from "./counters";

export type RunResult = {
  method: Method;
  sent: number;
  before: number;
  after: number;
  ms: number;
} | { error: string };

/**
 * 同時アクセスを PEOPLE 件ぶん再現して、増えた数を数える。
 * A・B・C は同じ1つの数を増やし、前後の差で結果を出すので、テストは1つずつしか走らせない（counters.ts の startTest）
 */
export async function run(_prev: RunResult | null, formData: FormData): Promise<RunResult> {
  const method = String(formData.get("method")) as Method;
  if (!["naive", "batch", "log"].includes(method)) return { error: "入力内容が正しくありません" };
  if (!startTest()) return { error: "別のテストを実行中です。終わってから押してください" };
  try {
    const before = await readTotal();
    const started = Date.now();
    const hit = { naive: hitNaive, batch: async () => hitBatch(), log: addLike }[method];
    await Promise.all(Array.from({ length: PEOPLE }, () => hit()));
    if (method === "batch") await batchSettled();
    const ms = Date.now() - started;
    const after = await readTotal();
    revalidatePath("/experiments/counter");
    return { method, sent: PEOPLE, before, after, ms };
  } catch (e) {
    console.error("counter run failed", e);
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    endTest();
  }
}
