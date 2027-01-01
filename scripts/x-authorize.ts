// X の OAuth 2.0 の認可を手元で 1 回だけ行い、リフレッシュトークンを取得する。
//
//   X_CLIENT_ID=... X_CLIENT_SECRET=... pnpm x-authorize --save
//
// --save を付けると、手元の gh でリポジトリの Secrets（X_REFRESH_TOKEN）に保存する。
// 付けない場合は、リフレッシュトークンを標準出力に表示する。
//
// 事前に X の開発者ポータルで、コールバック URL に REDIRECT_URI を登録しておく。
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import {
	buildAuthorizeUrl,
	challengeFor,
	clientFromEnv,
	createVerifier,
	exchangeCode,
	REFRESH_TOKEN_SECRET,
	saveRefreshToken,
} from "./x-oauth.ts";

const PORT = 8787;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const DEFAULT_REPO = "kzhrk/blog.kzhrk.com";
const TIMEOUT_MS = 5 * 60 * 1000;

/** ブラウザからのコールバックを待ち、認可コードを受け取る */
function waitForCode(state: string): Promise<string> {
	return new Promise((resolve, reject) => {
		const server = createServer((request, response) => {
			const url = new URL(request.url ?? "/", REDIRECT_URI);
			if (url.pathname !== "/callback") {
				response.writeHead(404).end();
				return;
			}
			const finish = (message: string, error?: Error) => {
				response.writeHead(error ? 400 : 200, {
					"Content-Type": "text/plain; charset=utf-8",
				});
				response.end(message);
				clearTimeout(timer);
				server.close();
				if (error) reject(error);
			};
			const denied = url.searchParams.get("error");
			if (denied) {
				finish("認可されませんでした。", new Error(`認可に失敗: ${denied}`));
				return;
			}
			if (url.searchParams.get("state") !== state) {
				finish("state が一致しません。", new Error("state が一致しません"));
				return;
			}
			const code = url.searchParams.get("code");
			if (!code) {
				finish("code がありません。", new Error("code がありません"));
				return;
			}
			finish("認可が完了しました。このタブは閉じて大丈夫です。");
			resolve(code);
		});
		const timer = setTimeout(() => {
			server.close();
			reject(new Error("時間内に認可が完了しませんでした"));
		}, TIMEOUT_MS);
		server.on("error", reject);
		server.listen(PORT, "127.0.0.1");
	});
}

async function main(args: string[]): Promise<void> {
	const client = clientFromEnv();
	const verifier = createVerifier();
	const state = randomBytes(16).toString("hex");

	console.log(
		"次の URL をブラウザで開いて、投稿先のアカウントで認可してください:\n",
	);
	console.log(
		buildAuthorizeUrl(client, REDIRECT_URI, state, challengeFor(verifier)),
	);
	console.log(`\n${REDIRECT_URI} でコールバックを待っています…`);

	const code = await waitForCode(state);
	const tokens = await exchangeCode(client, code, REDIRECT_URI, verifier);

	// 意図したアカウントで認可できたかを確かめる
	const response = await fetch("https://api.x.com/2/users/me", {
		headers: { Authorization: `Bearer ${tokens.accessToken}` },
	});
	if (!response.ok) {
		throw new Error(
			`GET /2/users/me が ${response.status} で失敗: ${await response.text()}`,
		);
	}
	const me = (await response.json()) as { data: { username: string } };
	console.log(`認可したアカウント: @${me.data.username}`);

	if (args.includes("--save")) {
		const repo = process.env.GITHUB_REPOSITORY || DEFAULT_REPO;
		await saveRefreshToken(repo, tokens.refreshToken);
		console.log(`${repo} の Secrets に ${REFRESH_TOKEN_SECRET} を保存しました`);
		return;
	}
	console.log(
		`\n次の値を GitHub Secrets の ${REFRESH_TOKEN_SECRET} に設定してください（1 回しか使えない秘密の値です）:\n`,
	);
	console.log(tokens.refreshToken);
}

await main(process.argv.slice(2));
