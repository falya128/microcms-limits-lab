"use server";

import { revalidatePath } from "next/cache";
import { failNext } from "@/lib/webhook-log";
import { postMessage } from "./messages";

export type PostState = { ok: boolean; message: string } | null;

const now = () => new Date().toLocaleTimeString("ja-JP", { timeZone: "Asia/Tokyo", hour12: false });

export async function send(_prev: PostState, formData: FormData): Promise<PostState> {
  const author = String(formData.get("author") ?? "").trim().slice(0, 20);
  const body = String(formData.get("body") ?? "").trim().slice(0, 200);
  if (!author || !body) return { ok: false, message: "名前と本文を入力してください" };
  try {
    await postMessage(author, body);
  } catch (e) {
    console.error("post failed", e);
    return { ok: false, message: "送信に失敗しました" };
  }
  revalidatePath("/experiments/chat");
  return { ok: true, message: "送信しました" };
}

/** 10件を続けて投稿し、Webhookの届く順番を見る */
export async function burst(): Promise<void> {
  const tag = now();
  for (let i = 1; i <= 10; i++) {
    await postMessage("連投テスト", `${tag} #${i}`);
  }
  revalidatePath("/experiments/chat");
}

/** 次に届く通知1件に 500 を返し、リトライが来るかを見る */
export async function failOnce(): Promise<void> {
  failNext(1);
  await postMessage("失敗テスト", `${now()} 500を返す通知`);
  revalidatePath("/experiments/chat");
}

/** 通知が届かず残った「わざと失敗させる」設定を取り消す */
export async function cancelFail(): Promise<void> {
  failNext(0);
  revalidatePath("/experiments/chat");
}
