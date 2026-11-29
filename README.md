# microCMS Limits Lab

「microCMS で作れないもの」を探しに行って、限界を確かめるための検証プロジェクトです。

microCMS は、ブログやお知らせの管理で使われることが多いヘッドレス CMS です。ヘッドレス CMS はサイトの見た目（表示する画面）を持たず、登録したデータを API で渡します。API でデータを読み書きできるので、いいねボタンや予約のような、本来は CMS の役割ではない機能もある程度は作れてしまいます。どこまで作れて、どこで無理が出るのかを、CMS らしくない題材を7つ選んで実際に作って確かめました。

- 技術：Next.js（App Router）＋ Server Actions（サーバー側で動く処理を画面から直接呼べる Next.js の機能）＋ microcms-js-sdk
- 動かした場所：手元の開発サーバー（Webhook の受信には Cloudflare の Quick Tunnel を使用）
- プラン：microCMS Hobby プラン（無料）のみ

## 結果

◎（何も工夫しなくても API を呼ぶだけでできた）・△（できたが、工夫が必要だった、または運用上の制約が残った）・×（無理だった）で判定しています。

| 題材 | 判定 | わかったこと | メモ |
|---|---|---|---|
| アンケート・投票 | △ | 同時に投票されても数え漏れないよう、1票 = 1件で作る | [notes/poll.md](notes/poll.md) |
| いいねボタン | △ | 「上書き」では、10回同時に押して1しか増えなかった | [notes/counter.md](notes/counter.md) |
| 予約システム | △ | 空きを確認してから予約すると、定員3人の枠に10件の予約が登録された | [notes/reservation.md](notes/reservation.md) |
| 掲示板・チャット | △ | すぐ届ける仕組みが見当たらず、定期的に取得し直す | [notes/chat.md](notes/chat.md) |
| 家計簿 | △ | 合計・平均は全件を取得して自分で計算 | [notes/ledger.md](notes/ledger.md) |
| ランキング | ◎ | 並び替えの条件を2つにすると、同点も登録順になった | [notes/ranking.md](notes/ranking.md) |
| 自分専用ToDo | ◎ | 追加・完了・削除は、基本的な API だけで作れた | [notes/todo.md](notes/todo.md) |

![トップページの判定表](notes/img/top.png)

## 方法

### 検証ルール

microCMS の制限（公式ドキュメントで確認）を踏まえたルールです。
Hobby プランの数値は料金プランページ、レートリミット（API を呼べる回数の上限）は制限事項ページ（プラン別の記載なし）によります。

- API キーは1個だけ使う。Hobby では API キーを2個まで作れる（料金プランページで確認）が、この検証では書き込み権限の付いたキー1個で読み書きしている。
  - 必要な API にだけ、個別権限で書き込みを許可する。
  - キーはサーバー側だけで使う。環境変数に `NEXT_PUBLIC_` を付けない（付けるとブラウザに渡る）。
  - `src/lib/microcms.ts` は `server-only` にしているので、ブラウザ側で動くコンポーネントから読み込むとビルドが失敗する。
- クライアントは microcms-js-sdk の `retry: true` を使う。429・5xx・通信エラーのとき最大2回送り直し、POST も対象になる。最初の POST が実は microCMS に届いていた場合、同じデータが2件登録されることがある。
- 書き込み（POST / PUT / PATCH / DELETE）はサービス全体で1秒に5回まで、読み取り（GET）もサービス全体で1秒に60回まで。アプリの書き込みは `src/lib/write-throttle.ts` を通し、1プロセス内で1秒に4回以下に抑える。`scripts/` のスクリプトは1件ごとに250ミリ秒待つ。同時アクセスのテストも、同時に走らせるのは10件までにする。
- API 数は Hobby では5個まで。足りない分は `entries` API を共用し、`kind` で題材を分ける。
- コンテンツ数（登録できるデータの件数）には、どのプランにも上限がある。1回ごとに1件追加する題材（投票・いいね・予約・チャット）は件数を消費する。検証環境の Hobby は10,000件まで。
- Webhook にはシークレットを設定し、`/api/webhook` で署名を検証する。

### 判定の方針

- 検証は Hobby プランで行うが、判定は有料プランでサービスとして運用する前提で行う。
- 上限のうち、閲覧者が増えるほど足りなくなるものだけを判定に含める。閲覧者の数に関係なく決まるものは、作る前に必要な分を見積もってプランを選べるので含めない。
- API 数・API キー数は、閲覧者が増えても変わらないため判定に含めない。
- コンテンツ数は、閲覧者の操作でデータを登録する作り方（投票・いいね・予約・チャット）のときだけ判定に含める。管理する側だけが登録する作り方（ToDo）なら含めない。
- レートリミットは、閲覧者が増えるほど呼ぶ回数が増え、プランを上げると増えるという記載もないため判定に含める。数値は「検証ルール」にある。

プラン別の上限は [notes/plans.md](notes/plans.md) にまとめています。

## 既知の限界

題材ごとの詳細は、各メモの「注意」にあります。

- 検証は Hobby プランだけで行った。
- いいねの「10回同時」と予約の「10件同時」は、どちらも1つのサーバーから10件の処理を同時に走らせたもの。10人が別々のブラウザから操作したものではない。サーバーは1台で検証した。
- 測った範囲は、家計簿が500件まで、ランキングが8件、チャットが10件続けて投稿するテスト。チャットの通知が順番どおりに届いたのはこの範囲での結果で、ドキュメントには順序の保証はないとある。
- 投票は、1人が何度でも投票できる。重複を防ぐ仕組みは作っていない。
- ToDo には、ログインや、利用者ごとにデータを分ける仕組みは作っていない。

## 手元で動かす

### 必要なもの

- Docker Desktop（Node.js はパソコンに入れず、Docker コンテナの中で動かす）
- microCMS のサービス（Hobby プラン）。このプロジェクトは API を5個使い、Hobby の上限も5個なので、ほかに API がないサービスで試す
- cloudflared（チャットの Webhook を試すときだけ。アカウント不要）

### セットアップ

1. microCMS の管理画面で、次の API を作る（どれもリスト形式）

   | API 名 | エンドポイント | フィールド | API キーの個別権限 |
   |---|---|---|---|
   | 投票 | `votes` | `choice`（セレクトフィールド・必須。選択肢は `Next.js`・`Astro`・`Nuxt`・`SvelteKit`） | GET・POST |
   | カウンター | `counters` | `slug`（テキスト・必須）、`count`（数字・必須） | GET・POST・PATCH |
   | 予約 | `reservations` | `slot`（テキスト・必須）、`name`（テキスト・必須） | GET・POST |
   | メッセージ | `messages` | `body`（テキスト・必須）、`author`（テキスト・必須） | GET・POST |
   | 記録 | `entries` | `kind`（テキスト・必須）、`title`（テキスト・必須）、`amount`（数字）、`done`（真偽値） | GET・POST・PATCH・DELETE |

   - `choice` の選択肢は、[choices.ts](src/app/experiments/poll/choices.ts) と同じ文字にする。
   - `entries` は家計簿・ランキング・ToDo で共用し、`kind`（`ledger` / `ranking` / `todo`）で分ける。

2. API キーを1個作る。デフォルト権限は GET だけにし、各 API に上の表の「API キーの個別権限」を付ける
3. `.env.example` を `.env.local` にコピーして、値を入れる
   - サービスのドメインと、手順2の API キー
   - Webhook のシークレット：自分で決めた文字列。手順7で microCMS にも同じ値を設定する
4. 依存関係を入れる（`docker compose run` では `npm install` が走らないため、最初に1回だけ必要）

   ```bash
   docker compose run --rm app npm install
   ```

5. `counters` の初期データ（`slug=shared` の1件）を作る。ないと、いいねボタンのページにエラーの文が表示され、数は 0 のままになる

   ```bash
   docker compose run --rm app node scripts/seed-counters.mjs
   ```

6. 開発サーバーを起動して http://localhost:3000 を開く（起動のたびに `npm install` が走る。手順4で入れてあれば、すぐ終わる）

   ```bash
   docker compose up
   ```

7. チャットの Webhook を試すときだけ、microCMS から手元のサーバーへ通知を届けるための一時的な URL を作る
   1. `cloudflared tunnel --url http://localhost:3000` を実行する（起動のたびに URL が変わる）
   2. microCMS の `messages` に Webhook（管理画面では「カスタム通知」）を設定する。URL は `<一時URL>/api/webhook`、シークレットは `.env.local` に入れた値
   3. 終わったらトンネルを止める
   - トンネルは `localhost:3000` 全体を外に出す。`src/middleware.ts` で、トンネル経由のリクエスト（Host が `*.trycloudflare.com`、または `cf-ray` ヘッダ付き）は `/api/webhook` 以外を 404 にしている。
   - このリポジトリで使った一時 URL は停止済み。
   - Webhook の受信記録はサーバーのメモリにあるので、サーバーを再起動すると消える。

ビルドや型チェックなど、ほかのコマンドもコンテナ内で実行します。

```bash
docker compose run --rm app npm run build
docker compose run --rm app npm run typecheck
```

`node_modules` と `.next` は Docker のボリュームに置いています。依存関係を入れ直したいときは `docker compose down -v` でボリュームごと消し、セットアップの手順4からやり直してください。

### 同じ検証をもう一度動かすとき

検証で作ったデータは削除せずに残しています（件数は [notes/remaining-data.md](notes/remaining-data.md)）。

- 初期データ（`counters` の `shared`）は、`docker compose run --rm app node scripts/seed-counters.mjs` で作る。すでにあれば何もしない。
- 家計簿のデータは、`docker compose run --rm app node scripts/seed-ledger.mjs <目標件数>` で目標件数まで追加する。家計簿の画面の「データを100件追加」ボタンでも、押すたびに100件増える。
- 画面のボタンを押すたびにデータが増える題材もある。
  - 投票・いいねボタン本体・ToDo の追加は1回で1件、いいねの比較テストは1回で最大10件、予約は1回で10件。
  - チャットは投稿1回で1件、「10件続けて投稿」は1回で10件、「次の通知をわざと失敗させる」は1回で1件。
  - 予約は毎回新しい枠で試すので、前の結果と混ざらない。
- ランキングは、8人分そろっていれば登録ボタンを出さない。足りないときは、まだ登録されていない人の分だけを追加するので、二重には登録しない。
- チャットの Webhook は、セットアップの手順7で一時 URL を作り直し、Webhook 設定の URL を直す。

**データを入れるスクリプトと画面のテストは、同時に動かさないでください**。それぞれが別々に書き込みの間隔を抑えているので、同時に動かすと合計で書き込みの上限（「検証ルール」を参照）を超えることがあります。

## 構成

`<slug>` は題材の英字名です（`poll`・`counter` など。画面の URL `/experiments/<slug>` にもなります）。

```
src/
  app/
    page.tsx                  題材の一覧（◎△×の判定表）
    globals.css               全題材で共通の見た目（ui-card・ui-btn など）
    experiments/<slug>/       題材ごとのページ
                              poll / counter / reservation / chat / ledger / ranking / todo
    experiments/lab.module.css  比較カード用の共通スタイル
    experiments/submit-button.tsx  送信中は押せなくなり「〜中…」と表示するボタン
    experiments/error.tsx     題材のページでエラーが起きたときの画面
    api/webhook/route.ts      Webhook の受け口（署名を検証して受信記録を残す）
  middleware.ts               トンネル経由のリクエストは Webhook の受け口だけを通す
  lib/
    microcms.ts               microCMS クライアント（サーバー専用）
    write-throttle.ts         書き込みを1秒に4回以下に抑える
    experiments.ts            題材の一覧と判定
    entries.ts                家計簿・ランキング・ToDo で共用する entries API
    webhook-log.ts            Webhook の受信記録（メモリ上）
scripts/
  seed-counters.mjs           counters の初期データを作る
  seed-ledger.mjs             家計簿のテストデータを目標件数まで追加する
notes/
  _template.md                題材ごとのメモのテンプレート
  <slug>.md                   題材ごとのメモ
  plans.md                    料金プラン別の上限
  remaining-data.md           残っている検証データ
```

## 題材を追加するとき

1. データの置き場所を決める。Hobby では API を5個とも使っているので、`entries` に新しい `kind` を足す（`src/lib/entries.ts` の `Kind` にも追加）か、API を増やせるプランで新しい API を作って個別権限を設定する
2. `notes/_template.md` をコピーして `notes/<slug>.md` を作る
3. `src/lib/experiments.ts` に題材を追加する（`verdict` は `未着手`）
4. `src/app/experiments/<slug>/page.tsx`（必要なら `actions.ts`）を作る
5. 結果が出たら `src/lib/experiments.ts` の `verdict` を更新し、この README の「結果」の表も同じ判定に直す

## ライセンス

[MIT](LICENSE)
