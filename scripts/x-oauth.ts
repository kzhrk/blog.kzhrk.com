// X の OAuth 2.0（Authorization Code Flow with PKCE）まわりの共通処理。
//
// アクセストークンは 2 時間で失効し、リフレッシュトークンは 1 回しか使えない。
// そのため、更新のたびに新しいリフレッシュトークンを GitHub Secrets へ書き戻す。
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";

export const AUTHORIZE_URL = "https://x.com/i/oauth2/authorize";
export const TOKEN_URL = "https://api.x.com/2/oauth2/token";
/** 投稿とアカウント確認に必要なスコープ。offline.access でリフレッシュトークンが発行される */
export const SCOPES = [
	"tweet.read",
	"tweet.write",
	"users.read",
	"offline.access",
];
/** リフレッシュトークンを保存する GitHub Secrets の名前 */
export const REFRESH_TOKEN_SECRET = "X_REFRESH_TOKEN";

export interface Client {
	clientId: string;
	/** confidential client のときだけ設定する */
	clientSecret?: string;
}

export interface Tokens {
	accessToken: string;
	refreshToken: string;
}

export function requireEnv(name: string): string {
	const value = process.env[name];
	if (!value) throw new Error(`環境変数 ${name} が設定されていません`);
	return value;
}

export function clientFromEnv(): Client {
	return {
		clientId: requireEnv("X_CLIENT_ID"),
		clientSecret: process.env.X_CLIENT_SECRET || undefined,
	};
}

/** PKCE の code_verifier を作る */
export function createVerifier(): string {
	return randomBytes(32).toString("base64url");
}

/** PKCE の code_challenge（S256）を求める */
export function challengeFor(verifier: string): string {
	return createHash("sha256").update(verifier).digest("base64url");
}

/** 認可画面の URL を組み立てる */
export function buildAuthorizeUrl(
	client: Client,
	redirectUri: string,
	state: string,
	challenge: string,
): string {
	const url = new URL(AUTHORIZE_URL);
	url.search = new URLSearchParams({
		response_type: "code",
		client_id: client.clientId,
		redirect_uri: redirectUri,
		scope: SCOPES.join(" "),
		state,
		code_challenge: challenge,
		code_challenge_method: "S256",
	})
		.toString()
		// X のドキュメントに合わせて、空白は + ではなく %20 で送る
		.replaceAll("+", "%20");
	return url.toString();
}

/** トークンエンドポイントへのリクエストを組み立てる */
export function tokenRequestInit(
	client: Client,
	params: Record<string, string>,
): RequestInit {
	const headers: Record<string, string> = {
		"Content-Type": "application/x-www-form-urlencoded",
	};
	if (client.clientSecret) {
		const basic = Buffer.from(
			`${client.clientId}:${client.clientSecret}`,
		).toString("base64");
		headers.Authorization = `Basic ${basic}`;
	}
	return {
		method: "POST",
		headers,
		body: new URLSearchParams({
			...params,
			client_id: client.clientId,
		}).toString(),
	};
}

async function requestTokens(
	client: Client,
	params: Record<string, string>,
): Promise<Tokens> {
	const response = await fetch(TOKEN_URL, tokenRequestInit(client, params));
	const text = await response.text();
	if (!response.ok) {
		// エラー応答にトークンは含まれないので、原因の特定のために本文を出す
		throw new Error(
			`POST ${TOKEN_URL} (${params.grant_type}) が ${response.status} で失敗: ${text}`,
		);
	}
	const data = JSON.parse(text) as {
		access_token?: string;
		refresh_token?: string;
	};
	if (!data.access_token || !data.refresh_token) {
		throw new Error(
			"トークンの応答に access_token か refresh_token がありません。スコープに offline.access が含まれているか確認してください",
		);
	}
	return { accessToken: data.access_token, refreshToken: data.refresh_token };
}

/** 認可コードをトークンに交換する */
export function exchangeCode(
	client: Client,
	code: string,
	redirectUri: string,
	verifier: string,
): Promise<Tokens> {
	return requestTokens(client, {
		grant_type: "authorization_code",
		code,
		redirect_uri: redirectUri,
		code_verifier: verifier,
	});
}

/** リフレッシュトークンを使って新しいトークンの組を取得する。古いリフレッシュトークンは無効になる */
export function refreshTokens(
	client: Client,
	refreshToken: string,
): Promise<Tokens> {
	return requestTokens(client, {
		grant_type: "refresh_token",
		refresh_token: refreshToken,
	});
}

/** GitHub Actions のログに値が出ないようにマスクする */
export function maskInActions(value: string): void {
	if (process.env.GITHUB_ACTIONS) console.log(`::add-mask::${value}`);
}

interface CommandResult {
	code: number;
	stderr: string;
}

/** コマンドを実行する。秘密の値は引数ではなく標準入力で渡す */
function run(
	command: string,
	args: string[],
	input?: string,
): Promise<CommandResult> {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			stdio: ["pipe", "ignore", "pipe"],
		});
		let stderr = "";
		child.stderr.on("data", (chunk) => {
			stderr += chunk;
		});
		child.on("error", reject);
		child.on("close", (code) => resolve({ code: code ?? 1, stderr }));
		child.stdin.end(input ?? "");
	});
}

/** リフレッシュトークンを消費する前に、Secrets を書き換えられる状態かを確かめる */
export async function assertCanSaveSecret(repo: string): Promise<void> {
	const result = await run("gh", [
		"api",
		`repos/${repo}/actions/secrets/public-key`,
		"--silent",
	]);
	if (result.code !== 0) {
		throw new Error(
			`${repo} の Secrets にアクセスできません。GH_TOKEN に Secrets の書き込み権限があるか確認してください: ${result.stderr.trim()}`,
		);
	}
}

/** 新しいリフレッシュトークンを GitHub Secrets に保存する */
export async function saveRefreshToken(
	repo: string,
	refreshToken: string,
): Promise<void> {
	let lastError = "";
	for (let attempt = 1; attempt <= 3; attempt++) {
		const result = await run(
			"gh",
			["secret", "set", REFRESH_TOKEN_SECRET, "--repo", repo],
			refreshToken,
		);
		if (result.code === 0) return;
		lastError = result.stderr.trim();
		await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
	}
	throw new Error(
		`${REFRESH_TOKEN_SECRET} の保存に失敗しました。古いリフレッシュトークンはすでに無効なので、pnpm x-authorize で認可をやり直してください: ${lastError}`,
	);
}

/**
 * リフレッシュトークンを更新して Secrets に書き戻し、アクセストークンを返す。
 * 新しいリフレッシュトークンを失わないよう、API を呼ぶ前に保存まで済ませる。
 */
export async function rotateRefreshToken(): Promise<string> {
	const client = clientFromEnv();
	const current = requireEnv(REFRESH_TOKEN_SECRET);
	const repo = requireEnv("GITHUB_REPOSITORY");
	requireEnv("GH_TOKEN");
	await assertCanSaveSecret(repo);

	const tokens = await refreshTokens(client, current);
	maskInActions(tokens.accessToken);
	maskInActions(tokens.refreshToken);
	await saveRefreshToken(repo, tokens.refreshToken);
	console.log(`${REFRESH_TOKEN_SECRET} を更新しました`);
	return tokens.accessToken;
}
