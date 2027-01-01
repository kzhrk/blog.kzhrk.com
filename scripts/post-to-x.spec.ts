import { describe, expect, it } from "vitest";
import {
	buildPostText,
	oauthHeader,
	postUrl,
	weightedLength,
} from "./post-to-x.ts";

describe("weightedLength", () => {
	it("半角は 1、全角は 2 として数える", () => {
		expect(weightedLength("abc 2026")).toBe(8);
		expect(weightedLength("振り返り")).toBe(8);
		expect(weightedLength("新 NISA")).toBe(7);
	});
});

describe("buildPostText", () => {
	it("タイトルと URL を改行でつなぐ", () => {
		expect(buildPostText("タイトル", "https://blog.kzhrk.com/posts/a")).toBe(
			"タイトル\nhttps://blog.kzhrk.com/posts/a",
		);
	});

	it("上限を超えるタイトルは末尾を省略する", () => {
		const text = buildPostText("あ".repeat(200), "https://example.com/");
		const [title] = text.split("\n");
		expect(title.endsWith("…")).toBe(true);
		// URL は 23、改行は 1 として数える
		expect(weightedLength(title) + 1 + 23).toBeLessThanOrEqual(280);
	});
});

describe("postUrl", () => {
	it("ファイル名から公開 URL を求める", () => {
		expect(postUrl("posts/2026-12-31-review-2026.md")).toBe(
			"https://blog.kzhrk.com/posts/2026/12/31/review-2026",
		);
	});
});

describe("oauthHeader", () => {
	it("OAuth 1.0a の署名を生成する", () => {
		const header = oauthHeader(
			"POST",
			"https://api.x.com/2/tweets",
			{
				apiKey: "key",
				apiKeySecret: "key secret!",
				accessToken: "tok-en",
				accessTokenSecret: "token/secret",
			},
			"nonce123",
			"1700000000",
		);
		// 期待値は Python の hmac で別途計算したもの
		expect(header).toContain(
			`oauth_signature="${encodeURIComponent("hZpppFvpqy0Drb7xhEvM8SCtF+w=")}"`,
		);
		expect(header.startsWith('OAuth oauth_consumer_key="key", ')).toBe(true);
	});
});
