"use client";

import { useActionState } from "react";
import { run, type RunResult } from "./actions";
import { PEOPLE } from "./config";
import styles from "../lab.module.css";

const INFO = {
  naive: {
    badge: "A",
    tone: styles.toneA,
    title: "上書き",
  },
  batch: {
    badge: "B",
    tone: styles.toneB,
    title: "まとめて上書き",
  },
  log: {
    badge: "C",
    tone: styles.toneC,
    title: "1件ずつ記録",
  },
} as const;

export function Runner({ method }: { method: keyof typeof INFO }) {
  const [state, action, pending] = useActionState<RunResult | null, FormData>(run, null);
  const info = INFO[method];
  const ok = state && !("error" in state) ? state : null;
  const increased = ok ? ok.after - ok.before : 0;
  const lost = ok ? ok.sent - increased : 0;
  // 押した数より多く増えたときは、テスト以外の書き込み（前回の B で書き込めず残った分など）が混ざっている
  const extra = -lost;
  return (
    <section className={`ui-card ${info.tone}`}>
      <div className={styles.head}>
        <span className={styles.badge}>{info.badge}</span>
        <h2>{info.title}</h2>
      </div>
      <form action={action}>
        <input type="hidden" name="method" value={method} />
        <button type="submit" disabled={pending} className={`ui-btn ${styles.full}`}>
          {pending ? "実行中…" : `${PEOPLE}回同時に押してみる`}
        </button>
      </form>
      {state && "error" in state && <p className={styles.ng}>{state.error}</p>}
      {ok && (
        <div className={styles.result}>
          <p className={styles.line}>
            {ok.sent}回押して、<strong>+{increased}</strong> {lost > 0 ? "だけ増えた" : "増えた"}
          </p>
          {extra > 0 ? (
            <p className={`${styles.verdict} ${styles.ng}`}>
              押した数より{extra}多く増えた（ほかの書き込みが混ざったため、この結果は使えない）
            </p>
          ) : (
            <p className={`${styles.verdict} ${lost > 0 ? styles.ng : styles.ok}`}>
              {lost > 0 ? `${lost}回分のいいねを数え漏れた` : `数え漏れなし（${ok.sent}回分）`}
            </p>
          )}
          <p className={styles.time}>かかった時間 {(ok.ms / 1000).toFixed(1)}秒</p>
        </div>
      )}
    </section>
  );
}
