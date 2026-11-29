import "server-only";
import { getClient } from "@/lib/microcms";
import { throttledWrite } from "@/lib/write-throttle";

export type Message = { id: string; body: string; author: string; createdAt: string };

export async function latestMessages(limit = 30) {
  const res = await getClient().getList<Message>({
    endpoint: "messages",
    queries: { orders: "-createdAt", limit, fields: "id,body,author,createdAt" },
  });
  return res.contents.reverse();
}

export async function postMessage(author: string, body: string) {
  return throttledWrite(() =>
    getClient().create({ endpoint: "messages", content: { author, body } }),
  );
}
