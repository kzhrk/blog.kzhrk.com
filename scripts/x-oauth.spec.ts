import { describe, expect, it } from "vitest";
import {
	buildAuthorizeUrl,
	challengeFor,
	tokenRequestInit,
} from "./x-oauth.ts";

describe("challengeFor", () => {
	it("code_verifier から S256 の code_challenge を求める", () => {
		// RFC 7636 の付録 B にある例
		expect(challengeFor("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
			"E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
		);
	});
});

describe("buildAuthorizeUrl", () => {
	it("認可画面の URL を組み立てる", () => {
		const url = new URL(
			buildAuthorizeUrl(
				{ clientId: "client" },
				"http://127.0.0.1:8787/callback",
				"state123",
				"challenge456",
			),
		);
		expect(url.origin + url.pathname).toBe("https://x.com/i/oauth2/authorize");
		expect(Object.fromEntries(url.searchParams)).toEqual({
			response_type: "code",
			client_id: "client",
			redirect_uri: "http://127.0.0.1:8787/callback",
			scope: "tweet.read tweet.write users.read offline.access",
			state: "state123",
			code_challenge: "challenge456",
			code_challenge_method: "S256",
		});
		// スコープの区切りは + ではなく %20 で送る
		expect(url.search).toContain("tweet.read%20tweet.write");
	});
});

describe("tokenRequestInit", () => {
	const params = { grant_type: "refresh_token", refresh_token: "r1" };

	it("confidential client は Basic 認証を付ける", () => {
		const init = tokenRequestInit(
			{ clientId: "client", clientSecret: "secret" },
			params,
		);
		expect(init.method).toBe("POST");
		expect(init.headers).toEqual({
			"Content-Type": "application/x-www-form-urlencoded",
			Authorization: `Basic ${btoa("client:secret")}`,
		});
		expect(init.body).toBe(
			"grant_type=refresh_token&refresh_token=r1&client_id=client",
		);
	});

	it("public client は Authorization ヘッダーを付けない", () => {
		const init = tokenRequestInit({ clientId: "client" }, params);
		expect(init.headers).toEqual({
			"Content-Type": "application/x-www-form-urlencoded",
		});
	});
});
