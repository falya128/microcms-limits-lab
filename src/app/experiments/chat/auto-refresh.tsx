"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** ms ごとに画面を取り直す（ポーリング） */
export function AutoRefresh({ ms = 3000 }: { ms?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), ms);
    return () => clearInterval(t);
  }, [router, ms]);
  return null;
}
