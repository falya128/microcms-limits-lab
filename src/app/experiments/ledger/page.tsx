import { listPage, type Entry } from "@/lib/entries";
import styles from "../lab.module.css";
import { SubmitButton } from "../submit-button";
import { seed100 } from "./actions";
import { CATEGORIES } from "./categories";

export const dynamic = "force-dynamic";

/** 100件ずつ全件を取り、取得回数と時間を測る */
async function fetchAll() {
  const started = Date.now();
  const all: Entry[] = [];
  let requests = 0;
  let total = Infinity;
  while (all.length < total) {
    // 作成日時の古い順に固定する（途中でデータが増えても末尾に足されるだけで、ページの境目がずれない）。
    // 作成日時が同じデータの順番は決まっていないので、作成日時が重ならない前提（登録は250ミリ秒以上空けている）
    const res = await listPage("ledger", all.length, { orders: "createdAt", fields: "id,title,amount" });
    requests += 1;
    total = res.totalCount;
    all.push(...res.contents);
    if (res.contents.length === 0) break;
  }
  return { all, requests, ms: Date.now() - started };
}

const yen = (n: number) => `${Math.round(n).toLocaleString("ja-JP")}円`;

export default async function LedgerPage() {
  let data: Awaited<ReturnType<typeof fetchAll>> | null = null;
  let error: string | null = null;
  try {
    data = await fetchAll();
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  const rows = CATEGORIES.map((c) => {
    const items = data?.all.filter((e) => e.title === c) ?? [];
    const sum = items.reduce((s, e) => s + (e.amount ?? 0), 0);
    return { c, count: items.length, sum, avg: items.length ? sum / items.length : 0 };
  });
  const grand = rows.reduce((s, r) => s + r.sum, 0);
  const max = Math.max(1, ...rows.map((r) => r.sum));

  return (
    <>
      <h1>家計簿</h1>
      <h2 className="ui-title">合計・平均は、何回の取得で出せる？</h2>
      {error && <p className={styles.ng}>{error}</p>}
      {data && (
        <div className={styles.grid} style={{ gridTemplateColumns: "1fr 1.4fr" }}>
          <section className={`ui-card ${styles.toneD}`}>
            <div className={styles.head}>
              <h2>取得の回数と時間</h2>
            </div>
            <p className={styles.line}>
              <strong>{data.all.length.toLocaleString("ja-JP")}件</strong> を集計するのに
            </p>
            <span className={styles.big}>{data.requests}回</span>
            <p className={styles.muted}>
              取得（1回100件まで）・ かかった時間 {(data.ms / 1000).toFixed(1)}秒
            </p>
            <form action={seed100} style={{ marginTop: 16 }}>
              <SubmitButton pendingText="追加中…（約25秒）" className={`ui-btn ${styles.full}`}>
                データを100件追加（約25秒）
              </SubmitButton>
            </form>
          </section>
          <section className={`ui-card ${styles.toneB}`}>
            <div className={styles.head}>
              <h2>カテゴリ別の集計</h2>
            </div>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>カテゴリ</th>
                  <th className={styles.num}>件数</th>
                  <th className={styles.num}>合計</th>
                  <th className={styles.num}>平均</th>
                  <th style={{ width: "34%" }} />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.c}>
                    <td>{r.c}</td>
                    <td className={styles.num}>{r.count}</td>
                    <td className={styles.num}>{yen(r.sum)}</td>
                    <td className={styles.num}>{yen(r.avg)}</td>
                    <td>
                      <div style={{ height: 10, borderRadius: 5, background: "var(--tone)", width: `${(r.sum / max) * 100}%` }} />
                    </td>
                  </tr>
                ))}
                <tr>
                  <th>合計</th>
                  <th className={styles.num}>{data.all.length}</th>
                  <th className={styles.num}>{yen(grand)}</th>
                  <th className={styles.num}>{yen(data.all.length ? grand / data.all.length : 0)}</th>
                  <th />
                </tr>
              </tbody>
            </table>
          </section>
        </div>
      )}
    </>
  );
}
