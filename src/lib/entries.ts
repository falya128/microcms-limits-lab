import "server-only";
import { getClient } from "@/lib/microcms";
import { throttledWrite } from "@/lib/write-throttle";

/**
 * 家計簿・ランキング・ToDo で共用する `entries` API。
 * Hobbyプランの API数（5個）の都合で1つにまとめ、`kind` で題材を分ける。
 */
export type Kind = "ledger" | "ranking" | "todo";

export type Entry = {
  id: string;
  kind: Kind;
  title: string;
  amount?: number | null;
  done?: boolean | null;
  createdAt: string;
};

export async function listPage(kind: Kind, offset: number, queries: Record<string, string> = {}) {
  return getClient().getList<Entry>({
    endpoint: "entries",
    queries: { filters: `kind[equals]${kind}`, limit: 100, offset, ...queries },
  });
}

export async function countEntries(kind: Kind) {
  const res = await getClient().getList({
    endpoint: "entries",
    queries: { filters: `kind[equals]${kind}`, limit: 0 },
  });
  return res.totalCount;
}

/** その id のデータが、指定した題材（kind）のものか。entries は共用なので、ほかの題材のデータを書き換えないよう確かめる */
export async function isKind(id: string, kind: Kind) {
  // ids はカンマ区切りで複数指定できるので、1件の id の形だけを受け付ける
  if (!/^[\w-]+$/.test(id)) return false;
  const res = await getClient().getList<Pick<Entry, "id">>({
    endpoint: "entries",
    queries: { ids: id, filters: `kind[equals]${kind}`, limit: 1, fields: "id" },
  });
  return res.totalCount > 0;
}

export async function addEntry(content: Omit<Entry, "id" | "createdAt">) {
  return throttledWrite(() => getClient().create({ endpoint: "entries", content }));
}

export async function updateEntry(id: string, content: Partial<Omit<Entry, "id" | "createdAt">>) {
  return throttledWrite(() => getClient().update({ endpoint: "entries", contentId: id, content }));
}

export async function deleteEntry(id: string) {
  return throttledWrite(() => getClient().delete({ endpoint: "entries", contentId: id }));
}
