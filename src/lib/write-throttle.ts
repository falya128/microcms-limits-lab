import "server-only";

/**
 * 書き込み（POST / PUT / PATCH / DELETE）のレートリミットは、サービス全体で 5回/秒。
 * 検証で上限を叩かないよう、書き込みを1件ずつ順番に、最低250ms（= 4回/秒）空けて実行する。
 *
 * 注意：この制御は1プロセスの中だけで効く。
 * サーバーを複数動かすと、合計では5回/秒を超えうる。
 */
const MIN_INTERVAL_MS = 250;

// どのページ・ルートから呼んでも同じ順番待ちを使うよう、globalThis に置く（webhook-log.ts と同じ）
type State = { lastRun: number; queue: Promise<unknown> };
const g = globalThis as unknown as { __writeThrottle?: State };
const state: State = (g.__writeThrottle ??= { lastRun: 0, queue: Promise.resolve() });

export function throttledWrite<T>(write: () => Promise<T>): Promise<T> {
  const run = state.queue.then(async () => {
    const wait = state.lastRun + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    state.lastRun = Date.now();
    return write();
  });
  // 1件の失敗で後続の書き込みが止まらないようにする
  state.queue = run.catch(() => undefined);
  return run;
}
