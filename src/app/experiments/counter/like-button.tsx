"use client";

import { useActionState, useState } from "react";
import { like, type LikeState } from "./like-actions";
import styles from "./like-button.module.css";

export function LikeButton({ initial }: { initial: number }) {
  const [state, action, pending] = useActionState<LikeState, FormData>(like, { likes: initial });
  const [liked, setLiked] = useState(false);

  return (
    <form
      style={{ textAlign: "center" }}
      action={(fd) => {
        setLiked(true);
        action(fd);
      }}
    >
      <button type="submit" disabled={pending} className={`${styles.like} ${liked ? styles.liked : ""}`}>
        <span aria-hidden className={styles.heart}>{liked ? "♥" : "♡"}</span>
        <span>いいね</span>
        <span className={styles.count}>{state.likes}</span>
      </button>
      {state.error && <p className={styles.error}>{state.error}</p>}
    </form>
  );
}
