import "server-only";
import { getClient } from "@/lib/microcms";
import { throttledWrite } from "@/lib/write-throttle";

/**
 * 画面の4つのボタン（いいね本体と A・B・C）は、すべて同じ1つの数を増やす。
 *   表示する数 = slug=shared の行の count（A・B が上書きする） + slug=like の記録の件数（C といいね本体が追加する）
 */
type CounterRow = { id: string; slug: string; count: number };

export type Method = "naive" | "batch" | "log";

async function sharedRow() {
  const res = await getClient().getList<CounterRow>({
    endpoint: "counters",
    queries: { filters: "slug[equals]shared", limit: 1 },
  });
  const row = res.contents[0];
  if (!row) throw new Error("counters に slug=shared の行がありません（scripts/seed-counters.mjs を実行）");
  return row;
}

async function likeRecords() {
  const res = await getClient().getList({
    endpoint: "counters",
    queries: { filters: "slug[equals]like", limit: 0 },
  });
  return res.totalCount;
}

/**
 * 比較テスト（A・B・C）を実行中か。テストは前後の差で結果を出すので、
 * 実行中にほかのテストやいいねボタン本体が同じ数を増やすと、結果が混ざる。
 * 1プロセスの中だけで効く（globalThis に置く理由は write-throttle.ts と同じ）
 */
const running = globalThis as unknown as { __counterRunning?: boolean };

export function isTestRunning() {
  return running.__counterRunning === true;
}

/** 実行中でなければ「実行中」にして true を返す */
export function startTest() {
  if (running.__counterRunning) return false;
  running.__counterRunning = true;
  return true;
}

export function endTest() {
  running.__counterRunning = false;
}

/** 画面に表示する、共通のいいね数 */
export async function readTotal(): Promise<number> {
  const [row, records] = await Promise.all([sharedRow(), likeRecords()]);
  return row.count + records;
}

/** 1件ずつ記録する（C といいね本体）。値を読んで書き換えないので、同時でも数え漏れない */
export async function addLike() {
  await throttledWrite(() =>
    getClient().create({ endpoint: "counters", content: { slug: "like", count: 1 } }),
  );
}

/** いまの数を読んで、1足した数で上書き */
export async function hitNaive() {
  const row = await sharedRow();
  await throttledWrite(() =>
    getClient().update({
      endpoint: "counters",
      contentId: row.id,
      content: { count: row.count + 1 },
    }),
  );
}

/**
 * B：サーバーのメモリ上の変数に押された数をためて、まとめて1回だけ上書きする。
 *   書き込むタイミング：最初の1件がたまってから FLUSH_AFTER_MS 後、または FLUSH_MAX 件たまった時点。
 *   注意：まだ書いていない分はメモリにしかないので、その間にサーバーが止まると消える。
 */
const FLUSH_AFTER_MS = 2000;
const FLUSH_MAX = 100;

type Deferred = { promise: Promise<void>; resolve: () => void; reject: (e: unknown) => void };

function deferred(): Deferred {
  let resolve!: () => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  // 待つ人がいないまま失敗しても、未処理のエラーにしない
  promise.catch(() => undefined);
  return { promise, resolve, reject };
}

type Batch = {
  buffered: number;
  timer?: ReturnType<typeof setTimeout>;
  /** タイマー待ちのまとまり */
  current: Deferred | null;
  /** いちばん新しいまとまりの書き込みが終わると解決する */
  last: Promise<void>;
  /** まとめた書き込みを1つずつ順番に実行するための列 */
  writes: Promise<void>;
};

// どのページ・ルートから呼んでも同じ値を使うよう、globalThis に置く
const g = globalThis as unknown as { __likeBatch?: Batch };
const batch: Batch = (g.__likeBatch ??= {
  buffered: 0,
  current: null,
  last: Promise.resolve(),
  writes: Promise.resolve(),
});

function flush() {
  if (batch.timer) clearTimeout(batch.timer);
  batch.timer = undefined;
  const n = batch.buffered;
  batch.buffered = 0;
  const done = batch.current;
  batch.current = null;
  if (!done) return;
  // 前のまとめた書き込みが終わってから、いまの数を読む（重なると、古い数を読んで上書きしてしまう）
  batch.writes = batch.writes.then(async () => {
    try {
      if (n > 0) {
        const row = await sharedRow();
        await throttledWrite(() =>
          getClient().update({
            endpoint: "counters",
            contentId: row.id,
            content: { count: row.count + n },
          }),
        );
      }
      done.resolve();
    } catch (e) {
      console.error("batch flush failed", e);
      // 失敗したぶんは戻して、次に押されたときにまとめて書く
      // （ここで自動で書き直すと、失敗が続く間は2秒ごとに書き込みを試し続けてしまう）
      batch.buffered += n;
      done.reject(e);
    }
  });
}

function arm() {
  if (batch.current || batch.buffered === 0) return;
  batch.current = deferred();
  batch.last = batch.current.promise;
  batch.timer = setTimeout(flush, FLUSH_AFTER_MS);
}

export function hitBatch() {
  batch.buffered += 1;
  arm();
  if (batch.buffered >= FLUSH_MAX) flush();
}

/** いちばん新しいまとめた書き込みが終わるまで待つ。書き込みに失敗したときはエラーになる（検証用） */
export function batchSettled() {
  return batch.last;
}
