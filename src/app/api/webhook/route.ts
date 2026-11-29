import { createHmac, timingSafeEqual } from "node:crypto";
import { consumeFail, recordEvent } from "@/lib/webhook-log";

/**
 * microCMS の Webhook（管理画面では「カスタム通知」）の受け口。
 * 管理画面でシークレットを設定すると x-microcms-signature ヘッダが付くので、
 * リクエストボディから HMAC-SHA256 を計算して照合する。
 *
 * 公式ドキュメント：失敗（通信エラー・4xx・5xx）してもリトライは行われない。
 * 原則として操作の実行順に通知されるが、厳密な制御はなく順序は保証されない。
 * チャットの題材で、これを実際に確かめるために受信記録を残す。
 */
export async function POST(request: Request) {
  const secret = process.env.MICROCMS_WEBHOOK_SECRET;
  if (!secret) {
    return Response.json({ error: "MICROCMS_WEBHOOK_SECRET is not set" }, { status: 500 });
  }

  const body = await request.text();
  const signature = request.headers.get("x-microcms-signature") ?? "";
  const expected = createHmac("sha256", secret).update(body).digest("hex");

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ error: "invalid signature" }, { status: 401 });
  }

  let payload: { api: string; id: string | null; type: "new" | "edit" | "delete" };
  try {
    payload = JSON.parse(body);
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  // 「わざと失敗させる」のはチャット（messages）の通知だけ。ほかの API の通知で設定を使わない
  const fail = payload.api === "messages" && consumeFail();
  recordEvent({
    receivedAt: new Date().toISOString(),
    api: payload.api,
    id: payload.id,
    type: payload.type,
    failedOnPurpose: fail,
  });
  console.log(`[webhook] api=${payload.api} id=${payload.id} type=${payload.type} fail=${fail}`);

  if (fail) return Response.json({ error: "failed on purpose" }, { status: 500 });
  return Response.json({ ok: true });
}
