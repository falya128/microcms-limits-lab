/** 検証する題材の一覧 */
export type Verdict = "未着手" | "検証中" | "◎" | "△" | "×";

export type Experiment = {
  slug: string;
  title: string;
  expectedWall: string;
  verdict: Verdict;
};

export const experiments: Experiment[] = [
  {
    slug: "poll",
    title: "アンケート・投票",
    expectedWall: "閲覧者がデータを書き込む。同時に投票されても、数え漏れないか",
    verdict: "△",
  },
  {
    slug: "counter",
    title: "いいねボタン",
    expectedWall: "数を「1増やす」更新の機能が見当たらない。同時に押されても数え漏れないか。書き込みは1秒に5回まで",
    verdict: "△",
  },
  {
    slug: "reservation",
    title: "予約システム",
    expectedWall: "「空きがあるときだけ追加する」といった、条件付きで書き込む機能がドキュメントに見当たらない",
    verdict: "△",
  },
  {
    slug: "chat",
    title: "掲示板・チャット",
    expectedWall: "投稿をすぐ相手の画面に届ける仕組みが見当たらない。Webhook は失敗しても再送されず、届く順番も保証されない（公式ドキュメント）",
    verdict: "△",
  },
  {
    slug: "ledger",
    title: "家計簿",
    expectedWall: "合計や平均を計算する機能が見当たらない（一覧の取得にあるのは絞り込み・並び替え・件数の取得など）。一度に取得できるのは100件まで",
    verdict: "△",
  },
  {
    slug: "ranking",
    title: "ランキング",
    expectedWall: "同点のときの並び順が決まっていない（公式ドキュメント）",
    verdict: "◎",
  },
  {
    slug: "todo",
    title: "自分専用ToDo",
    expectedWall: "特になし（何も工夫しなくても作れそうな題材）。ログインや、利用者ごとのデータの分離はしない",
    verdict: "◎",
  },
];
