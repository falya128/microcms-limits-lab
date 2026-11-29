import { NextResponse, type NextRequest } from "next/server";

/**
 * Webhook を受けるために Cloudflare の Quick Tunnel を開くと、アプリ全体がインターネットから見える。
 * トンネル経由のリクエストは Webhook の受け口だけを通し、画面や Server Actions は 404 にする。
 *   トンネル経由かどうか：Host が *.trycloudflare.com、または Cloudflare が付ける cf-ray ヘッダがある
 */
export function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const viaTunnel = host.endsWith(".trycloudflare.com") || request.headers.has("cf-ray");
  if (viaTunnel && request.nextUrl.pathname !== "/api/webhook") {
    return new NextResponse("Not Found", { status: 404 });
  }
  return NextResponse.next();
}
