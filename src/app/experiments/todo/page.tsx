import { listPage, type Entry } from "@/lib/entries";
import styles from "../lab.module.css";
import { SubmitButton } from "../submit-button";
import { addTodo, removeTodo, toggleTodo } from "./actions";
import todo from "./todo.module.css";

export const dynamic = "force-dynamic";

/** 1回の取得は100件までなので、100件ずつ全件を取る */
async function fetchAllTodos() {
  const items: Entry[] = [];
  let total = Infinity;
  while (items.length < total) {
    const res = await listPage("todo", items.length, { orders: "createdAt" });
    total = res.totalCount;
    items.push(...res.contents);
    if (res.contents.length === 0) break;
  }
  return items;
}

export default async function TodoPage() {
  let items: Entry[] = [];
  let error: string | null = null;
  try {
    items = await fetchAllTodos();
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const left = items.filter((e) => !e.done).length;

  return (
    <>
      <h1>自分専用ToDo</h1>
      <h2 className="ui-title">追加・完了・削除は、工夫なしで作れる？</h2>
      {error && <p className={styles.ng}>{error}</p>}
      <section className={`ui-card ${styles.toneD} ${todo.card}`}>
        <form action={addTodo} className={todo.add}>
          <input name="title" placeholder="やること" className={todo.input} />
          <SubmitButton pendingText="追加中…">追加</SubmitButton>
        </form>
        <ul className={todo.list}>
          {items.map((e) => (
            <li key={e.id} className={todo.item}>
              <form action={toggleTodo}>
                <input type="hidden" name="id" value={e.id} />
                <input type="hidden" name="done" value={String(!!e.done)} />
                {/* 送信中は押せなくする（連打で同じ書き込みを重ねない）。見た目は変えない */}
                <SubmitButton
                  className={`${todo.check} ${e.done ? todo.checked : ""}`}
                  ariaLabel="完了を切り替え"
                  pendingText={e.done ? "✓" : ""}
                >
                  {e.done ? "✓" : ""}
                </SubmitButton>
              </form>
              <span className={e.done ? todo.doneText : undefined}>{e.title}</span>
              <form action={removeTodo} className={todo.remove}>
                <input type="hidden" name="id" value={e.id} />
                <SubmitButton className={todo.removeBtn} ariaLabel="削除" pendingText="×">
                  ×
                </SubmitButton>
              </form>
            </li>
          ))}
          {items.length === 0 && <li className={styles.muted}>まだありません</li>}
        </ul>
        <p className={styles.muted}>残り {left}件 ・ 全{items.length}件</p>
      </section>
    </>
  );
}
