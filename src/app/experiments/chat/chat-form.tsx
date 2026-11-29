"use client";

import { useActionState, useEffect, useState } from "react";
import { send, type PostState } from "./actions";
import chat from "./chat.module.css";

export function ChatForm() {
  const [state, action, pending] = useActionState<PostState, FormData>(send, null);
  // 送信後にフォームが初期値に戻っても、名前は残す
  const [author, setAuthor] = useState("ゲスト");
  // 本文は、送信に成功したときだけ消す（失敗したときは書いた文を残す）
  const [body, setBody] = useState("");
  useEffect(() => {
    if (state?.ok) setBody("");
  }, [state]);
  return (
    <form action={action} className={chat.form}>
      <input
        name="author"
        placeholder="名前"
        value={author}
        onChange={(e) => setAuthor(e.target.value)}
        className={chat.input}
        style={{ width: 90 }}
      />
      <input
        name="body"
        placeholder="メッセージ"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className={chat.input}
        style={{ flex: 1 }}
      />
      <button type="submit" disabled={pending} className="ui-btn">
        {pending ? "…" : "送信"}
      </button>
      {state && !state.ok && <p className={chat.err}>{state.message}</p>}
    </form>
  );
}
