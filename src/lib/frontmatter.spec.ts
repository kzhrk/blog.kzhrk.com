import { describe, expect, it } from "vitest";
import { parseFrontmatter } from "./frontmatter";
import { postFilenames, postFiles } from "./postFiles";

const md = (frontmatter: string, body = "本文\n") =>
	`---\n${frontmatter}\n---\n${body}`;

describe("parseFrontmatter", () => {
	it("フロントマターと本文を分ける", () => {
		const { data, content } = parseFrontmatter(
			md(
				"title: タイトル\ndate: 2026-12-31\ntags: [技術, 雑記]\nsummary: 概要 (補足)、です。",
				"\n1 行目\n\n## 見出し\n",
			),
		);

		expect(data).toEqual({
			title: "タイトル",
			date: "2026-12-31",
			tags: ["技術", "雑記"],
			summary: "概要 (補足)、です。",
		});
		expect(content).toBe("\n1 行目\n\n## 見出し\n");
	});

	it("引用符で囲んだ文字列を解釈する", () => {
		expect(
			parseFrontmatter(md('title: "新 NISA: \\"3年目\\""\ndate: 2026-12-31'))
				.data.title,
		).toBe('新 NISA: "3年目"');
		expect(
			parseFrontmatter(md("title: 'It''s a post'\ndate: 2026-12-31")).data
				.title,
		).toBe("It's a post");
	});

	it("コロンを含む素の文字列は、最初のコロンでキーと値に分ける", () => {
		expect(
			parseFrontmatter(md("title: W3C: Statement\ndate: 2026-12-31")).data
				.title,
		).toBe("W3C: Statement");
	});

	it("空の tags と、引用符付きのタグを解釈する", () => {
		expect(
			parseFrontmatter(md("title: t\ndate: 2026-12-31\ntags: []")).data.tags,
		).toEqual([]);
		expect(
			parseFrontmatter(
				md('title: t\ndate: 2026-12-31\ntags: ["Advent Calendar", 技術]'),
			).data.tags,
		).toEqual(["Advent Calendar", "技術"]);
	});

	it("本文中の --- はフロントマターの終わりとして扱わない", () => {
		const { content } = parseFrontmatter(
			md("title: t\ndate: 2026-12-31", "前\n\n---\n\n後\n"),
		);
		expect(content).toBe("前\n\n---\n\n後\n");
	});

	it("CRLF の改行を扱える", () => {
		const { data, content } = parseFrontmatter(
			"---\r\ntitle: t\r\ndate: 2026-12-31\r\n---\r\n本文\r\n",
		);
		expect(data.title).toBe("t");
		expect(content).toBe("本文\n");
	});

	it.each([
		["フロントマターがない", "本文だけ\n"],
		["フロントマターが閉じられていない", "---\ntitle: t\ndate: 2026-12-31\n"],
		["title がない", md("date: 2026-12-31")],
		["date がない", md("title: t")],
		["date の形式が違う", md("title: t\ndate: 2026/12/31")],
		["date が存在しない日付", md("title: t\ndate: 2026-13-45")],
		["未知のキー", md("title: t\ndate: 2026-12-31\ndraft: true")],
		["キーの重複", md("title: t\ntitle: u\ndate: 2026-12-31")],
		["複数行の値", md("title: t\ndate: 2026-12-31\nsummary: |\n  複数行")],
		["リスト形式の tags", md("title: t\ndate: 2026-12-31\ntags:\n  - 技術")],
		["閉じていない引用符", md('title: "t\ndate: 2026-12-31')],
		["空の値", md("title:\ndate: 2026-12-31")],
	])("%s 場合はエラーにする", (_, raw) => {
		expect(() => parseFrontmatter(raw)).toThrow(Error);
	});

	it("すべての記事のフロントマターを解釈できる", () => {
		expect(postFilenames.length).toBeGreaterThan(0);
		for (const file of postFilenames) {
			const { data } = parseFrontmatter(postFiles[file]);
			expect(data.title).not.toBe("");
			expect(data.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(data.tags?.length).toBeGreaterThan(0);
			expect(data.summary).toBeTruthy();
		}
	});
});
