// 家計簿のデータを、合計が目標件数になるまで追加する（1件ごとに250ミリ秒待つ）。
//   docker compose run --rm app node scripts/seed-ledger.mjs 300
import { createClient } from "microcms-js-sdk";

if (!process.env.MICROCMS_SERVICE_DOMAIN || !process.env.MICROCMS_API_KEY) {
  console.error("MICROCMS_SERVICE_DOMAIN と MICROCMS_API_KEY を .env.local に設定してください（.env.example を参照）");
  process.exit(1);
}

const target = Number(process.argv[2] ?? 100);
if (!Number.isInteger(target) || target < 0) {
  console.error(`目標件数は0以上の整数で指定してください（指定：${process.argv[2]}）`);
  process.exit(1);
}
const client = createClient({
  serviceDomain: process.env.MICROCMS_SERVICE_DOMAIN,
  apiKey: process.env.MICROCMS_API_KEY,
  retry: true,
});
const CATEGORIES = ["食費", "日用品", "交通", "娯楽"];

const { totalCount } = await client.getList({
  endpoint: "entries",
  queries: { filters: "kind[equals]ledger", limit: 0 },
});
console.log(`現在 ${totalCount}件 → 目標 ${target}件`);

for (let i = totalCount; i < target; i++) {
  const title = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  const amount = (Math.floor(Math.random() * 50) + 1) * 100;
  await client.create({ endpoint: "entries", content: { kind: "ledger", title, amount } });
  await new Promise((r) => setTimeout(r, 250));
  if ((i + 1) % 50 === 0) console.log(`${i + 1}件`);
}
console.log("完了");
