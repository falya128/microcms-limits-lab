"use server";

import { PEOPLE } from "./config";
import { reserveCheckFirst, reserveThenJudge, summarize } from "./reservations";

export type Method = "check" | "judge";
export type RunResult =
  | { method: Method; people: number; saidOk: number; records: number; confirmed: number; ms: number }
  | { error: string };

/** 新しい枠を作り、PEOPLE 人分の予約を同時に送る */
export async function run(_prev: RunResult | null, formData: FormData): Promise<RunResult> {
  const method = String(formData.get("method")) as Method;
  if (method !== "check" && method !== "judge") return { error: "入力内容が正しくありません" };
  const slot = `test-${method}-${Date.now()}`;
  const fn = method === "check" ? reserveCheckFirst : reserveThenJudge;
  try {
    const started = Date.now();
    const results = await Promise.all(
      Array.from({ length: PEOPLE }, (_, i) => fn(slot, `user${i + 1}`)),
    );
    const ms = Date.now() - started;
    const { records, confirmed } = await summarize(slot);
    return {
      method,
      people: PEOPLE,
      saidOk: results.filter((r) => r.accepted).length,
      records,
      confirmed: method === "check" ? records : confirmed,
      ms,
    };
  } catch (e) {
    console.error("reservation run failed", e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

