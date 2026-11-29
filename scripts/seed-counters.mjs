// counters の初期データ（slug=shared の行）を、無ければ作る。
//   docker compose run --rm app node scripts/seed-counters.mjs
import { createClient } from "microcms-js-sdk";

if (!process.env.MICROCMS_SERVICE_DOMAIN || !process.env.MICROCMS_API_KEY) {
  console.error("MICROCMS_SERVICE_DOMAIN と MICROCMS_API_KEY を .env.local に設定してください（.env.example を参照）");
  process.exit(1);
}

const client = createClient({
  serviceDomain: process.env.MICROCMS_SERVICE_DOMAIN,
  apiKey: process.env.MICROCMS_API_KEY,
  retry: true,
});

const found = await client.getList({
  endpoint: "counters",
  queries: { filters: "slug[equals]shared", limit: 1 },
});
if (found.totalCount > 0) {
  console.log(`shared: 既にあります (${found.contents[0].id})`);
} else {
  const res = await client.create({ endpoint: "counters", content: { slug: "shared", count: 0 } });
  console.log(`shared: 作成しました (${res.id})`);
}
