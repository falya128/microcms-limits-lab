import { countEntries, listPage, type Entry } from "@/lib/entries";
import styles from "../lab.module.css";
import { SubmitButton } from "../submit-button";
import { seedPlayers } from "./actions";
import { PLAYERS } from "./config";

export const dynamic = "force-dynamic";

const TRIES = 5;

/** 同じ条件で TRIES 回取得し、毎回の並び順を比べる */
async function fetchTimes(orders: string) {
  const results: Entry[][] = [];
  for (let i = 0; i < TRIES; i++) {
    const res = await listPage("ranking", 0, { orders, fields: "id,title,amount,createdAt" });
    results.push(res.contents);
  }
  const key = (list: Entry[]) => list.map((e) => e.id).join(",");
  const changed = results.slice(1).filter((r) => key(r) !== key(results[0])).length;
  return { first: results[0], changed };
}

function Ranking({ list, tone, title, orders, changed }: {
  list: Entry[];
  tone: string;
  title: string;
  orders: string;
  changed: number;
}) {
  const scores = list.map((e) => e.amount);
  const tied = (n: number | null | undefined) => scores.filter((s) => s === n).length > 1;
  return (
    <section className={`ui-card ${tone}`}>
      <div className={styles.head}>
        <h2>{title}</h2>
      </div>
      <p className={styles.muted} style={{ margin: "0 0 10px" }}>
        <code>orders={orders}</code>
      </p>
      <table className={styles.table}>
        <tbody>
          {list.map((e, i) => (
            <tr key={e.id}>
              <td style={{ width: 52, whiteSpace: "nowrap" }}>{i + 1}位</td>
              <td>{e.title}</td>
              <td className={styles.num} style={tied(e.amount) ? { fontWeight: 700, color: "var(--tone)" } : undefined}>
                {e.amount}点{tied(e.amount) && "（同点）"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={styles.result}>
        <p className={styles.line}>
          同じ条件で{TRIES}回取得して、並び順が変わったのは <strong>{changed}回</strong>
        </p>
      </div>
    </section>
  );
}

export default async function RankingPage() {
  let error: string | null = null;
  let count = 0;
  let plain: Awaited<ReturnType<typeof fetchTimes>> | null = null;
  let stable: Awaited<ReturnType<typeof fetchTimes>> | null = null;
  try {
    count = await countEntries("ranking");
    if (count > 0) {
      plain = await fetchTimes("-amount");
      stable = await fetchTimes("-amount,createdAt");
    }
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  return (
    <>
      <h1>ランキング</h1>
      <h2 className="ui-title">同じ点数の人は、どの順番で並ぶ？</h2>
      {error && <p className={styles.ng}>{error}</p>}
      {count < PLAYERS.length && !error && (
        <form action={seedPlayers}>
          <SubmitButton pendingText="登録中…">同点を含む8人分のスコアを登録</SubmitButton>
        </form>
      )}
      {plain && (
        <p className={styles.muted} style={{ margin: "0 0 14px" }}>
          登録した順：
          {[...plain.first]
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
            .map((e) => `${e.title}（${e.amount}点）`)
            .join(" → ")}
        </p>
      )}
      {plain && stable && (
        <div className={styles.grid} style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
          <Ranking list={plain.first} tone={styles.toneB} title="点数だけで並べる" orders="-amount" changed={plain.changed} />
          <Ranking list={stable.first} tone={styles.toneC} title="同点なら登録順で並べる" orders="-amount,createdAt" changed={stable.changed} />
        </div>
      )}
    </>
  );
}
