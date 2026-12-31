// 新規記事を X に投稿する。deploy ワークフローから実行する。
//
//   node scripts/post-to-x.ts posts/2026-12-31-review-2026.md [...]
//
// DRY_RUN=1 を指定すると、投稿せずに本文だけを出力する。
import { createHmac, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";
import matter from "gray-matter";
import { SITE_URL } from "../src/lib/constants.ts";
import { filenameToSlug } from "../src/lib/slug.ts";

const API_BASE = "https://api.x.com/2";
/** 1 投稿の上限。全角文字は 2、URL は長さによらず 23 として数える */
const MAX_WEIGHT = 280;
const URL_WEIGHT = 23;

export interface Credentials {
	apiKey: string;
	apiKeySecret: string;
	accessToken: string;
	accessTokenSecret: string;
}

/** X の文字数カウントの近似。ラテン文字などは 1、それ以外（日本語や絵文字）は 2 */
export function weightedLength(text: string): number {
	let weight = 0;
	for (const char of text) {
		const code = char.codePointAt(0) ?? 0;
		const isLight =
			code <= 0x10ff ||
			(code >= 0x2000 && code <= 0x200d) ||
			(code >= 0x2010 && code <= 0x201f) ||
			(code >= 0x2032 && code <= 0x2037);
		weight += isLight ? 1 : 2;
	}
	return weight;
}

/** 投稿本文（タイトル + 改行 + URL）を組み立てる。上限を超えるタイトルは末尾を省略する */
export function buildPostText(title: string, url: string): string {
	const titleBudget = MAX_WEIGHT - URL_WEIGHT - 1;
	let shortTitle = title.trim();
	if (weightedLength(shortTitle) > titleBudget) {
		const chars = [...shortTitle];
		while (weightedLength(`${chars.join("")}…`) > titleBudget) chars.pop();
		shortTitle = `${chars.join("")}…`;
	}
	return `${shortTitle}\n${url}`;
}

/** 記事ファイルのパスから公開 URL を求める */
export function postUrl(filePath: string): string {
	return `${SITE_URL}/posts/${filenameToSlug(basename(filePath))}`;
}

function percentEncode(value: string): string {
	return encodeURIComponent(value).replace(
		/[!'()*]/g,
		(char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
	);
}

/** OAuth 1.0a（HMAC-SHA1）の Authorization ヘッダーを作る。JSON ボディは署名対象に含めない */
export function oauthHeader(
	method: string,
	url: string,
	credentials: Credentials,
	nonce = randomBytes(16).toString("hex"),
	timestamp = Math.floor(Date.now() / 1000).toString(),
): string {
	const params: Record<string, string> = {
		oauth_consumer_key: credentials.apiKey,
		oauth_nonce: nonce,
		oauth_signature_method: "HMAC-SHA1",
		oauth_timestamp: timestamp,
		oauth_token: credentials.accessToken,
		oauth_version: "1.0",
	};
	const parameterString = Object.keys(params)
		.sort()
		.map((key) => `${percentEncode(key)}=${percentEncode(params[key])}`)
		.join("&");
	const baseString = [method.toUpperCase(), url, parameterString]
		.map(percentEncode)
		.join("&");
	const signingKey = `${percentEncode(credentials.apiKeySecret)}&${percentEncode(credentials.accessTokenSecret)}`;
	const signature = createHmac("sha1", signingKey)
		.update(baseString)
		.digest("base64");

	const header = Object.entries({ ...params, oauth_signature: signature })
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([key, value]) => `${percentEncode(key)}="${percentEncode(value)}"`)
		.join(", ");
	return `OAuth ${header}`;
}

async function request(
	method: "GET" | "POST",
	url: string,
	credentials: Credentials,
	body?: unknown,
): Promise<unknown> {
	const headers: Record<string, string> = {
		Authorization: oauthHeader(method, url, credentials),
	};
	const init: RequestInit = { method, headers };
	if (body !== undefined) {
		headers["Content-Type"] = "application/json";
		init.body = JSON.stringify(body);
	}
	const response = await fetch(url, init);
	const text = await response.text();
	if (!response.ok) {
		throw new Error(`${method} ${url} が ${response.status} で失敗: ${text}`);
	}
	return JSON.parse(text);
}

function requireEnv(name: string): string {
	const value = process.env[name];
	if (!value) throw new Error(`環境変数 ${name} が設定されていません`);
	return value;
}

async function main(files: string[]): Promise<void> {
	const dryRun = Boolean(process.env.DRY_RUN);
	const texts: string[] = [];
	for (const file of files) {
		const { data } = matter(await readFile(file, "utf8"));
		if (data.draft) {
			console.log(`スキップ（下書き）: ${file}`);
			continue;
		}
		if (typeof data.title !== "string" || data.title === "") {
			throw new Error(`${file} に title がありません`);
		}
		texts.push(buildPostText(data.title, postUrl(file)));
	}

	if (texts.length === 0) {
		console.log("投稿する新規記事はありません");
		return;
	}
	if (dryRun) {
		for (const text of texts) console.log(`[dry run]\n${text}\n`);
		return;
	}

	const credentials: Credentials = {
		apiKey: requireEnv("X_API_KEY"),
		apiKeySecret: requireEnv("X_API_KEY_SECRET"),
		accessToken: requireEnv("X_ACCESS_TOKEN"),
		accessTokenSecret: requireEnv("X_ACCESS_TOKEN_SECRET"),
	};

	// 別アカウントのトークンが設定されていた場合に誤投稿しないよう、投稿前に確認する
	const expected = requireEnv("X_USERNAME");
	const me = (await request("GET", `${API_BASE}/users/me`, credentials)) as {
		data: { username: string };
	};
	if (me.data.username.toLowerCase() !== expected.toLowerCase()) {
		throw new Error(
			`トークンのアカウント（@${me.data.username}）が投稿先（@${expected}）と一致しません`,
		);
	}

	for (const text of texts) {
		const result = (await request("POST", `${API_BASE}/tweets`, credentials, {
			text,
		})) as { data: { id: string } };
		console.log(
			`投稿しました: https://x.com/${expected}/status/${result.data.id}`,
		);
	}
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
	await main(process.argv.slice(2));
}
