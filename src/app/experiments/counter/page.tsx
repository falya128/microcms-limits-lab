import { PEOPLE } from "./config";
import { readTotal } from "./counters";
import { LikeButton } from "./like-button";
import { Runner } from "./runner";
import styles from "../lab.module.css";

export const dynamic = "force-dynamic";

export default async function CounterPage() {
  let likes = 0;
  let error: string | null = null;
  try {
    likes = await readTotal();
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  return (
    <>
      <h1>いいねボタン</h1>
      <section className="ui-hero">
        <LikeButton key={likes} initial={likes} />
      </section>

      <h2 className="ui-title">
        同時に{PEOPLE}回押されたら、いいねは{PEOPLE}増える？
      </h2>
      {error && <p className={styles.ng}>{error}</p>}
      <div className={styles.grid}>
        <Runner method="naive" />
        <Runner method="batch" />
        <Runner method="log" />
      </div>
    </>
  );
}
