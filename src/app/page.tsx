import Link from "next/link";
import { experiments, type Verdict } from "@/lib/experiments";
import styles from "./home.module.css";

const TONE: Record<Verdict, string> = {
  "◎": styles.good,
  "△": styles.soso,
  "×": styles.bad,
  検証中: styles.wip,
  未着手: styles.wip,
};

export default function Home() {
  return (
    <>
      <h1>microCMS で作れないものを探す</h1>
      <p className="ui-lead">
        本来は CMS の役割ではない機能を microCMS で作り、◎（何も工夫しなくても API を呼ぶだけでできた）・△（できたが、工夫が必要だった、または運用上の制約が残った）・×（無理だった）で判定しました。
      </p>
      <section className={`ui-card ${styles.card}`}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.nowrap}>題材</th>
              <th>予想される壁</th>
              <th className={`${styles.nowrap} ${styles.center}`}>判定</th>
            </tr>
          </thead>
          <tbody>
            {experiments.map((e) => (
              <tr key={e.slug}>
                <td className={styles.nowrap}>
                  <Link href={`/experiments/${e.slug}`}>{e.title}</Link>
                </td>
                <td className={styles.wall}>{e.expectedWall}</td>
                <td className={styles.center}>
                  <span className={`${styles.badge} ${TONE[e.verdict]}`}>{e.verdict}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
