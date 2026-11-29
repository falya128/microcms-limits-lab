"use client";

import { useActionState } from "react";
import { run, type Method, type RunResult } from "./actions";
import { CAPACITY, PEOPLE } from "./config";
import styles from "../lab.module.css";

const INFO = {
  check: {
    badge: "A",
    tone: styles.toneA,
    title: "空きを確認してから予約",
  },
  judge: {
    badge: "B",
    tone: styles.toneC,
    title: "予約してから先着判定",
  },
} as const;

export function Runner({ method }: { method: Method }) {
  const [state, action, pending] = useActionState<RunResult | null, FormData>(run, null);
  const info = INFO[method];
  const ok = state && !("error" in state) ? state : null;
  // 登録された予約（A）か、その場で「予約できた」と返した件数（B）の多いほうが、定員を超えていないか
  const over = ok ? Math.max(ok.confirmed, ok.saidOk) - CAPACITY : 0;
  return (
    <section className={`ui-card ${info.tone}`}>
      <div className={styles.head}>
        <span className={styles.badge}>{info.badge}</span>
        <h2>{info.title}</h2>
      </div>
      <form action={action}>
        <input type="hidden" name="method" value={method} />
        <button type="submit" disabled={pending} className={`ui-btn ${styles.full}`}>
          {pending ? "実行中…" : `${PEOPLE}件同時に予約してみる`}
        </button>
      </form>
      {state && "error" in state && <p className={styles.ng}>{state.error}</p>}
      {ok && (
        <div className={styles.result}>
          <p className={styles.line}>
            定員{CAPACITY}人の枠に、登録された予約 <strong>{ok.records}件</strong>
            {method === "judge" && `（うち先頭${ok.confirmed}件を確定として扱う）`}
          </p>
          <p className={`${styles.verdict} ${over > 0 ? styles.ng : styles.ok}`}>
            {over > 0 ? `${over}件の定員超え` : "定員どおり"}
          </p>
          <p className={styles.time}>
            その場で「予約できた」と返した件数 {ok.saidOk}件 ・ かかった時間 {(ok.ms / 1000).toFixed(1)}秒
          </p>
        </div>
      )}
    </section>
  );
}
