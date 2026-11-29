import { recentEvents, staleFails } from "@/lib/webhook-log";
import styles from "../lab.module.css";
import { SubmitButton } from "../submit-button";
import { burst, cancelFail, failOnce } from "./actions";
import { AutoRefresh } from "./auto-refresh";
import { ChatForm } from "./chat-form";
import chat from "./chat.module.css";
import { latestMessages, type Message } from "./messages";

export const dynamic = "force-dynamic";

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("ja-JP", { timeZone: "Asia/Tokyo", hour12: false });

const TYPE_LABEL: Record<string, string> = { new: "追加", edit: "編集", delete: "削除" };

/** 表示する Webhook の件数（新しい順にこの件数まで） */
const EVENTS_SHOWN = 11;

export default async function ChatPage() {
  let recent: Message[] = [];
  let error: string | null = null;
  try {
    recent = await latestMessages(30);
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const messages = recent.slice(-8);
  const byId = new Map(recent.map((m) => [m.id, m]));
  const events = recentEvents()
    .filter((e) => e.api === "messages")
    .slice(0, EVENTS_SHOWN);
  const fails = staleFails();

  return (
    <>
      <AutoRefresh />
      <h1>掲示板・チャット</h1>
      <h2 className="ui-title">投稿の通知は、もれなく順番どおりに届く？</h2>
      {error && <p className={styles.ng}>{error}</p>}
      <div className={chat.grid}>
        <section className={`ui-card ${chat.tone} ${chat.card}`}>
          <h2>チャット</h2>
          <ul className={chat.messages}>
            {messages.map((m) => (
              <li key={m.id} className={chat.message}>
                <span className={chat.meta}>
                  {m.author} ・ {time(m.createdAt)}
                </span>
                <span className={chat.bubble}>{m.body}</span>
              </li>
            ))}
            {messages.length === 0 && <li className={chat.empty}>まだ投稿がありません</li>}
          </ul>
          <ChatForm />
        </section>

        <section className={`ui-card ${chat.toneLog} ${chat.card}`}>
          <h2>届いた Webhook（新しい順）</h2>
          <div className={chat.buttons}>
            <form action={burst}>
              <SubmitButton pendingText="投稿中…">10件続けて投稿</SubmitButton>
            </form>
            <form action={failOnce}>
              <SubmitButton pendingText="投稿中…">次の通知をわざと失敗させる</SubmitButton>
            </form>
          </div>
          {fails > 0 && (
            <form action={cancelFail} className={chat.buttons}>
              <p className={styles.ng}>通知が届かず、次に届く通知{fails}件に500を返す設定が残っています</p>
              <SubmitButton pendingText="取り消し中…">取り消す</SubmitButton>
            </form>
          )}
          {events.length === 0 ? (
            <p className={chat.empty}>まだ届いていません（通知を受け取るには、インターネットからアクセスできる URL が必要です）</p>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={chat.nowrap}>受信時刻</th>
                  <th className={chat.nowrap}>操作</th>
                  <th>投稿</th>
                  <th className={`${styles.num} ${chat.nowrap}`}>届くまで</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e, i) => {
                  const m = e.id ? byId.get(e.id) : undefined;
                  const lag = m ? (Date.parse(e.receivedAt) - Date.parse(m.createdAt)) / 1000 : null;
                  return (
                    <tr key={`${e.receivedAt}-${i}`}>
                      <td>{time(e.receivedAt)}</td>
                      <td className={chat.nowrap}>{TYPE_LABEL[e.type] ?? e.type}</td>
                      <td className={e.failedOnPurpose ? chat.fail : undefined}>
                        {m ? m.body : e.id}
                        {e.failedOnPurpose && "（わざと失敗させた）"}
                      </td>
                      <td className={`${styles.num} ${chat.nowrap}`}>{lag === null ? "-" : `${lag.toFixed(1)}秒`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
