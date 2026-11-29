"use client";

import { useActionState } from "react";
import { vote, type VoteState } from "./actions";
import { CHOICES, QUESTION } from "./choices";
import styles from "./poll.module.css";

export function VoteForm() {
  const [state, action, pending] = useActionState<VoteState, FormData>(vote, null);
  return (
    <form action={action}>
      <h2 className={styles.heading}>{QUESTION}</h2>
      {CHOICES.map((c) => (
        <label key={c} className={styles.option}>
          <input type="radio" name="choice" value={c} required />
          {c}
        </label>
      ))}
      <button type="submit" disabled={pending} className={`ui-btn ${styles.submit}`}>
        {pending ? "送信中…" : "投票する"}
      </button>
      {state && (
        <p role="status" className={`${styles.status} ${state.ok ? styles.ok : styles.ng}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
