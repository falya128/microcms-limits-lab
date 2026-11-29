import { getClient } from "@/lib/microcms";
import { CHOICES } from "./choices";
import styles from "./poll.module.css";
import { VoteForm } from "./vote-form";

export const dynamic = "force-dynamic";

/** 選択肢ごとに絞り込み、limit=0 で totalCount だけ取る */
async function countVotes() {
  const client = getClient();
  return Promise.all(
    CHOICES.map(async (c) => {
      const res = await client.getList({
        endpoint: "votes",
        queries: { limit: 0, filters: `choice[contains]${c}` },
      });
      return { choice: c, count: res.totalCount };
    }),
  );
}

export default async function PollPage() {
  let results: Awaited<ReturnType<typeof countVotes>> | null = null;
  let error: string | null = null;
  try {
    results = await countVotes();
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const total = results?.reduce((s, r) => s + r.count, 0) ?? 0;
  const max = results ? Math.max(...results.map((r) => r.count)) : 0;

  return (
    <>
      <h1>アンケート・投票</h1>
      <h2 className="ui-title">票の数は、どうやって数える？</h2>
      <div className={styles.grid}>
        <section className={`ui-card ${styles.voteTone}`}>
          <VoteForm />
        </section>
        <section className={`ui-card ${styles.resultTone}`}>
          <h2 className={styles.heading}>結果</h2>
          <p className={styles.total}>合計 <strong>{total}</strong> 票</p>
          {error && <p className={styles.error}>集計の取得に失敗しました：{error}</p>}
          {results && (
            <ul className={styles.bars}>
              {results.map((r) => {
                const pct = total > 0 ? (r.count / total) * 100 : 0;
                const leader = max > 0 && r.count === max;
                return (
                  <li key={r.choice} className={`${styles.bar} ${leader ? styles.leader : ""}`}>
                    <div className={styles.barHead}>
                      <span>{r.choice}</span>
                      <span>
                        {r.count}票（{Math.round(pct)}%）
                      </span>
                    </div>
                    <div
                      className={styles.track}
                      role="img"
                      aria-label={`${r.choice} ${r.count}票`}
                    >
                      <div className={styles.fill} style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
