"use client";

/** 題材のページや Server Actions でエラーが起きたときに出す画面 */
export default function ExperimentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="ui-card">
      <h2>処理に失敗しました</h2>
      {/* 本番ビルドでは、サーバー側のエラーの中身は伏せられる。サーバーのログと突き合わせられるよう digest も出す */}
      <p>{error.message}</p>
      {error.digest && <p>エラーID：{error.digest}</p>}
      <button type="button" className="ui-btn" onClick={reset}>
        もう一度表示する
      </button>
    </section>
  );
}
