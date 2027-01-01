---
title: GitHub Actions からの X への自動投稿を OAuth 2.0 に移行した
date: 2027-01-03
tags: [技術]
summary: 新しい X アプリでは OAuth 1.0a が使えず、GitHub Actions からの自動投稿が 401 で失敗した。OAuth 2.0 (PKCE) に移行し、1 回しか使えないリフレッシュトークンを実行のたびに GitHub Secrets へ書き戻す仕組みと、トークンを失わないための工夫をまとめる。
---

このブログでは、新しい記事を main ブランチにマージすると、GitHub Actions がデプロイのあとに記事のタイトルと URL を X へ投稿するようにしている。この仕組みを入れた直後、最初の投稿が 401 エラーで失敗した。

原因は、X の API が新しいアプリで OAuth 1.0a を受け付けなくなっていたことだった。投稿の処理を OAuth 2.0 に書き換えたので、その記録を残しておく。OAuth 2.0 にすると、GitHub Actions のような「人がいない環境」ではリフレッシュトークンの扱いが面倒になる。この記事の中心はそこだ。

## 401 の原因

最初の実装は OAuth 1.0a だった。API Key、API Key Secret、Access Token、Access Token Secret の 4 つを GitHub Secrets に入れて、リクエストに HMAC-SHA1 の署名を付ける、昔からある方式だ。

ところが、投稿の前にアカウントを確認する `GET /2/users/me` が 401 を返した。

```
Error: GET https://api.x.com/2/users/me が 401 で失敗: {
  "title": "Unauthorized",
  "type": "about:blank",
  "status": 401,
  "detail": "Unauthorized"
}
```

署名の実装を疑ったが、問題は見つからなかった。Secrets を入れ直しても変わらない。そこで、手元で 4 つの値の形を調べる診断スクリプトを書いた。値そのものは表示せず、長さと形だけを見るものだ。

わかったのは次の 2 点だった。

- API Key と API Key Secret の組は有効 (この 2 つだけで通る API は成功する)
- Access Token が 91 文字あり、OAuth 1.0a の「数字-英数字」という形をしていない

つまり、Secrets に入れていたのは OAuth 2.0 の Access Token だった。開発者コンソールの Keys & Tokens のページを見直すと、2026 年 12 月 1 日以降に作ったアプリでは OAuth 1.0a を使えないので、ユーザー認証には OAuth 2.0 を使うように、という注意書きがあった。

僕のアプリは作ったばかりなので、そもそも OAuth 1.0a のトークンを発行できなかった。X のドキュメントによると、既存のアプリも OAuth 1.0a を使えるのは 2027 年 3 月 31 日までだ。どちらにしても OAuth 2.0 に移る必要があった。

## OAuth 2.0 で変わること

OAuth 1.0a のトークンは失効しないので、4 つの値を Secrets に入れておけばずっと使えた。OAuth 2.0 はそうはいかない。

| トークン | 有効期間 | 注意点 |
| --- | --- | --- |
| アクセストークン | 2 時間 | API を呼ぶときに使う |
| リフレッシュトークン | 約 6 か月 | 1 回しか使えない。使うと新しいものが返る |

アクセストークンは 2 時間で切れるので、Secrets に入れておいても意味がない。投稿のたびに、リフレッシュトークンを使って取り直すことになる。

やっかいなのは、リフレッシュトークンが 1 回きりだという点だ。使った時点で古いものは無効になり、代わりに新しいリフレッシュトークンが返ってくる。これを保存し損ねると、次の投稿ができなくなる。GitHub Actions のジョブは毎回まっさらな環境で動くので、保存先は GitHub Secrets しかない。つまり、ワークフローの中から Secrets を書き換える必要がある。

## 全体の構成

作ったものは次の 4 つだ。外部のライブラリは使わず、Node.js の標準機能と `gh` コマンドだけで書いている。

| ファイル | 役割 |
| --- | --- |
| `scripts/x-oauth.ts` | PKCE、トークンの交換と更新、Secrets への書き戻し |
| `scripts/x-authorize.ts` | 手元で 1 回だけ実行する認可スクリプト |
| `scripts/post-to-x.ts` | デプロイ後に新しい記事を投稿する |
| `scripts/refresh-x-token.ts` | 月に 1 回、リフレッシュトークンを更新する |

GitHub Secrets には次の 4 つを入れる。

| Secret | 内容 |
| --- | --- |
| `X_CLIENT_ID` | X アプリの OAuth 2.0 Client ID |
| `X_CLIENT_SECRET` | X アプリの OAuth 2.0 Client Secret |
| `X_REFRESH_TOKEN` | リフレッシュトークン。実行のたびに自動で書き換わる |
| `SECRETS_WRITE_TOKEN` | Secrets を書き換えるための GitHub のトークン |

最後の `SECRETS_WRITE_TOKEN` が必要なのは、ワークフローに標準で渡される `GITHUB_TOKEN` では Secrets を書き換えられないからだ。このリポジトリだけを対象にして、権限を「Secrets: Read and write」だけに絞った fine-grained personal access token を作って入れている。

## 初回の認可

最初のリフレッシュトークンだけは、人がブラウザで認可して取得する必要がある。これは手元で 1 回だけ実行するスクリプトにした。

事前に、X の開発者コンソールで OAuth 2.0 のユーザー認証を有効にして、アプリの権限を Read and write にする。コールバック URL には `http://127.0.0.1:8787/callback` を登録しておく。

スクリプトの流れは次のとおりだ。Authorization Code Flow with PKCE という、OAuth 2.0 の標準的な手順になる。

1. ランダムな `code_verifier` を作り、その SHA-256 を `code_challenge` として認可 URL に付ける
2. 認可 URL を表示する。ブラウザで開いて、投稿先のアカウントで許可する
3. ローカルに立てた HTTP サーバーが、コールバックで認可コードを受け取る
4. 認可コードと `code_verifier` をトークンエンドポイントに送り、アクセストークンとリフレッシュトークンを受け取る
5. `GET /2/users/me` で、意図したアカウントで認可できたかを表示する
6. リフレッシュトークンを `gh secret set` で GitHub Secrets に保存する

認可 URL に付けるスコープは次の 4 つにした。`offline.access` を付けないと、リフレッシュトークンが発行されない。

```ts
export const SCOPES = [
	"tweet.read",
	"tweet.write",
	"users.read",
	"offline.access",
];
```

実行するコマンドはこれだけだ。

```bash
X_CLIENT_ID=... X_CLIENT_SECRET=... pnpm x-authorize --save
```

`--save` を付けると、手元の `gh` のログインを使って Secrets に保存するので、リフレッシュトークンが画面に出ない。

## 投稿時の流れ

デプロイのあとに動く投稿のジョブは、次の順番で処理する。

1. push で追加された記事のファイルを探す。なければ何もしない
2. Secrets に書き込める状態かを確かめる
3. リフレッシュトークンで、新しいアクセストークンとリフレッシュトークンを取得する
4. 新しいリフレッシュトークンを Secrets に保存する
5. `GET /2/users/me` で、投稿先のアカウントと一致するかを確かめる
6. `POST /2/tweets` で投稿する

トークンの更新は、トークンエンドポイントに `grant_type=refresh_token` を送るだけだ。Client Secret を持つアプリ (confidential client) なので、Client ID と Client Secret を Basic 認証で付けている。次のコードは、記事用に簡略化したものだ。

```ts
const response = await fetch("https://api.x.com/2/oauth2/token", {
	method: "POST",
	headers: {
		"Content-Type": "application/x-www-form-urlencoded",
		Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
	},
	body: new URLSearchParams({
		grant_type: "refresh_token",
		refresh_token: refreshToken,
		client_id: clientId,
	}).toString(),
});
```

2 から 4 をまとめたのが次の関数だ。

```ts
export async function rotateRefreshToken(): Promise<string> {
	const client = clientFromEnv();
	const current = requireEnv("X_REFRESH_TOKEN");
	const repo = requireEnv("GITHUB_REPOSITORY");
	requireEnv("GH_TOKEN");
	await assertCanSaveSecret(repo);

	const tokens = await refreshTokens(client, current);
	maskInActions(tokens.accessToken);
	maskInActions(tokens.refreshToken);
	await saveRefreshToken(repo, tokens.refreshToken);
	return tokens.accessToken;
}
```

Secrets への保存は `gh secret set` に任せている。GitHub の API で Secrets を書き込むには、リポジトリの公開鍵で値を暗号化する必要があるが、`gh` がそれをやってくれる。GitHub Actions のランナーには `gh` が最初から入っているので、追加のインストールもいらない。

ワークフロー側は、環境変数を渡すだけだ。

```yaml
- name: Post to X
  if: steps.posts.outputs.files != ''
  run: pnpm post-to-x $FILES
  env:
    FILES: ${{ steps.posts.outputs.files }}
    X_USERNAME: kzhrk0430
    X_CLIENT_ID: ${{ secrets.X_CLIENT_ID }}
    X_CLIENT_SECRET: ${{ secrets.X_CLIENT_SECRET }}
    X_REFRESH_TOKEN: ${{ secrets.X_REFRESH_TOKEN }}
    # 新しいリフレッシュトークンを Secrets に書き戻すためのトークン
    GH_TOKEN: ${{ secrets.SECRETS_WRITE_TOKEN }}
```

## リフレッシュトークンを失わないための工夫

この仕組みでいちばん怖いのは、「古いリフレッシュトークンは使ってしまったのに、新しいものを保存できなかった」という状態だ。こうなると、手元で認可をやり直すしかない。そうならないように、いくつか手を打った。

### 投稿する記事がないときは更新しない

デプロイのワークフローは、記事以外の変更でも動く。そのたびにリフレッシュトークンを使うと、失敗する機会が増えるだけだ。新しい記事があるときだけ更新する。

### 更新の前に、書き込めるかを確かめる

リフレッシュトークンを使う前に、Secrets の API にアクセスできるかを `gh api` で確かめている。GitHub のトークンが期限切れだったり、権限が足りなかったりした場合は、ここで止まる。古いリフレッシュトークンはまだ使っていないので、トークンを直して再実行すればよい。

### API を呼ぶ前に保存する

新しいリフレッシュトークンは、受け取った直後に保存する。アカウントの確認や投稿はそのあとだ。投稿が失敗してジョブが落ちても、リフレッシュトークンは保存済みなので、次の実行に影響しない。保存は 3 回まで再試行する。

### 同時に実行させない

2 つのジョブが同じリフレッシュトークンを同時に使うと、片方は必ず失敗する。投稿のジョブと、あとで書く月次の更新のジョブに、同じ `concurrency` のグループを設定した。

```yaml
concurrency:
  group: x-token
  cancel-in-progress: false
```

### トークンをログに出さない

受け取ったトークンは、`::add-mask::` で GitHub Actions のログからマスクする。`gh secret set` に渡すときも、コマンドの引数ではなく標準入力で渡している。引数に書くと、プロセスの一覧などから見えてしまうからだ。

## 月に 1 回の更新

リフレッシュトークンは、使わないまま約 6 か月たつと失効する。記事を半年書かないことは十分にありうるので、月に 1 回、更新だけを行うワークフローを足した。

```yaml
name: refresh-x-token

on:
  schedule:
    - cron: "17 3 1 * *"
  workflow_dispatch:
```

やることは、投稿のジョブと同じ `rotateRefreshToken()` を呼ぶだけだ。`workflow_dispatch` も付けてあるので、手動でも実行できる。

## まとめ

OAuth 2.0 に移行してから最初の記事で、リフレッシュトークンの更新、Secrets への書き戻し、X への投稿までが通った。

- 2026 年 12 月 1 日以降に作った X アプリでは、OAuth 1.0a が使えない
- OAuth 2.0 のリフレッシュトークンは 1 回きりなので、使うたびに新しいものを保存する
- GitHub Actions では、Secrets の書き込み権限だけを持つトークンと `gh secret set` で書き戻す
- 保存を先に、API の呼び出しを後にする

OAuth 1.0a のときより仕組みは複雑になった。ただ、漏れたときにずっと使えてしまうトークンを Secrets に置かなくて済むようになったのは、よい変化だと思う。

## 参考にしたページ

- [Migrate from OAuth 1.0a to OAuth 2.0](https://docs.x.com/fundamentals/authentication/oauth-2-0/oauth-1-0a-token-exchange)
- [OAuth 2.0 Authorization Code Flow with PKCE](https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code)
