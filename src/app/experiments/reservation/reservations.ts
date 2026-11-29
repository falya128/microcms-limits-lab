import "server-only";
import { getClient } from "@/lib/microcms";
import { throttledWrite } from "@/lib/write-throttle";
import { CAPACITY } from "./config";

type Reservation = { id: string; slot: string; name: string; createdAt: string };

async function listSlot(slot: string) {
  const res = await getClient().getList<Reservation>({
    endpoint: "reservations",
    queries: { filters: `slot[equals]${slot}`, limit: 100, fields: "id,slot,name,createdAt" },
  });
  // 先着順：作成日時、同時刻なら id で並べる（microCMS の並び替えは同じ値のときの順番が決まっていないので、自前で決める）
  return res.contents.sort((a, b) =>
    a.createdAt === b.createdAt ? a.id.localeCompare(b.id) : a.createdAt.localeCompare(b.createdAt),
  );
}

async function add(slot: string, name: string) {
  return throttledWrite(() =>
    getClient().create({ endpoint: "reservations", content: { slot, name } }),
  );
}

/** 空きを確認してから予約する。確認と追加の間に他の人が入ると、定員を超える */
export async function reserveCheckFirst(slot: string, name: string) {
  const res = await getClient().getList({
    endpoint: "reservations",
    queries: { filters: `slot[equals]${slot}`, limit: 0 },
  });
  if (res.totalCount >= CAPACITY) return { accepted: false };
  await add(slot, name);
  return { accepted: true };
}

/** 先に予約を記録し、そのあと先着順で定員内かを判定する */
export async function reserveThenJudge(slot: string, name: string) {
  const { id } = await add(slot, name);
  const list = await listSlot(slot);
  const rank = list.findIndex((r) => r.id === id);
  return { accepted: rank >= 0 && rank < CAPACITY };
}

/** あとから見た結果：記録の件数と、先着順で定員内に入る人数 */
export async function summarize(slot: string) {
  const list = await listSlot(slot);
  return { records: list.length, confirmed: Math.min(list.length, CAPACITY) };
}
