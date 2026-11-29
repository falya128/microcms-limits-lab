import "server-only";
import { createClient } from "microcms-js-sdk";

/**
 * microCMSクライアント（サーバー専用）。
 *
 * この検証では、書き込み権限の付いたAPIキー1個で読み書きしている。
 * そのキーをブラウザに出さないよう、"server-only" で
 * クライアントコンポーネントから import するとビルドエラーになるようにしている。
 */
let client: ReturnType<typeof createClient> | undefined;

export function getClient() {
  if (client) return client;

  const serviceDomain = process.env.MICROCMS_SERVICE_DOMAIN;
  const apiKey = process.env.MICROCMS_API_KEY;
  if (!serviceDomain || !apiKey) {
    throw new Error(
      "MICROCMS_SERVICE_DOMAIN と MICROCMS_API_KEY を .env.local に設定してください（.env.example を参照）",
    );
  }

  client = createClient({
    serviceDomain,
    apiKey,
    // 429・5xx・通信エラーのとき、SDK 側で最大2回送り直す
    retry: true,
  });
  return client;
}
