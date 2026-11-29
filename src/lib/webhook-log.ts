import "server-only";

/**
 * Webhookの受信記録（メモリ上。サーバーを再起動すると消える）。
 * 受け口（/api/webhook）とチャットのページで共有するため globalThis に置く。
 */
export type WebhookEvent = {
  receivedAt: string;
  api: string;
  id: string | null;
  type: string;
  /** このリクエストにわざと 500 を返したか（リトライが来るかを見るため） */
  failedOnPurpose: boolean;
};

type Store = { events: WebhookEvent[]; failNext: number; failSetAt?: number };

const g = globalThis as unknown as { __webhookStore?: Store };
const store: Store = (g.__webhookStore ??= { events: [], failNext: 0 });

/** 設定してからこれだけたっても通知が来ていなければ、設定が残っているとみなす */
const STALE_AFTER_MS = 10_000;

export function recordEvent(e: WebhookEvent) {
  store.events.unshift(e);
  store.events.length = Math.min(store.events.length, 100);
}

export function recentEvents() {
  return store.events;
}

/** 次の n 件の通知に 500 を返す */
export function failNext(n: number) {
  store.failNext = n;
  store.failSetAt = Date.now();
}

/**
 * 通知が届かないまま残っている「500 を返す」設定の件数。
 * 設定した直後（通知を待っている間）は 0 を返す。
 */
export function staleFails() {
  if (store.failNext === 0 || store.failSetAt === undefined) return 0;
  return Date.now() - store.failSetAt > STALE_AFTER_MS ? store.failNext : 0;
}

export function consumeFail() {
  if (store.failNext > 0) {
    store.failNext -= 1;
    return true;
  }
  return false;
}
