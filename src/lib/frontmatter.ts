import type { Metadata } from "../types/index.ts";

export interface ParsedMarkdown {
	data: Metadata;
	content: string;
}

// 記事のフロントマターで使う書き方だけを解釈する、YAML のごく小さなサブセット。
//
//   ---
//   title: タイトル            … 文字列（"…" や '…' で囲んでもよい）
//   date: 2026-12-31           … YYYY-MM-DD
//   tags: [技術, 雑記]         … 1 行の配列
//   summary: 概要              … 文字列
//   ---
//
// 対応していない書き方（複数行の値、ネスト、未知のキーなど）は、
// 誤った内容のまま公開されないようエラーにする。

const DELIMITER = "---";
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
/** 素の文字列の先頭に置くと YAML では別の意味になる文字 */
const RESERVED_START = /^[[\]{}>|&*!%@`#,?-]/;

function parseString(value: string, key: string): string {
	if (value.startsWith('"')) {
		if (value.length < 2 || !value.endsWith('"')) {
			throw new Error(`${key} の引用符が閉じられていません: ${value}`);
		}
		try {
			return JSON.parse(value) as string;
		} catch {
			throw new Error(`${key} の値を解釈できません: ${value}`);
		}
	}
	if (value.startsWith("'")) {
		if (value.length < 2 || !value.endsWith("'")) {
			throw new Error(`${key} の引用符が閉じられていません: ${value}`);
		}
		return value.slice(1, -1).replaceAll("''", "'");
	}
	if (value === "" || RESERVED_START.test(value)) {
		throw new Error(`${key} の値は対応していない書き方です: ${value}`);
	}
	return value;
}

function parseTags(value: string): string[] {
	if (!value.startsWith("[") || !value.endsWith("]")) {
		throw new Error(`tags は [a, b] の形式で書いてください: ${value}`);
	}
	const inner = value.slice(1, -1).trim();
	if (inner === "") return [];
	return inner.split(",").map((item) => parseString(item.trim(), "tags"));
}

function parseDate(value: string): string {
	if (!DATE_PATTERN.test(value) || Number.isNaN(Date.parse(value))) {
		throw new Error(`date は YYYY-MM-DD の形式で書いてください: ${value}`);
	}
	return value;
}

/** Markdown の先頭にあるフロントマターと本文を分ける */
export function parseFrontmatter(raw: string): ParsedMarkdown {
	const lines = raw.replaceAll("\r\n", "\n").split("\n");
	if (lines[0] !== DELIMITER) {
		throw new Error("フロントマターがありません");
	}
	const end = lines.indexOf(DELIMITER, 1);
	if (end === -1) {
		throw new Error("フロントマターが閉じられていません");
	}

	const data: Partial<Metadata> = {};
	for (const line of lines.slice(1, end)) {
		if (line.trim() === "") continue;
		const separator = line.indexOf(":");
		if (separator === -1 || /^\s/.test(line)) {
			throw new Error(`フロントマターの行を解釈できません: ${line}`);
		}
		const key = line.slice(0, separator);
		const value = line.slice(separator + 1).trim();
		if (key in data) {
			throw new Error(`フロントマターのキーが重複しています: ${key}`);
		}
		switch (key) {
			case "title":
				data.title = parseString(value, key);
				break;
			case "summary":
				data.summary = parseString(value, key);
				break;
			case "date":
				data.date = parseDate(value);
				break;
			case "tags":
				data.tags = parseTags(value);
				break;
			default:
				throw new Error(`フロントマターに未知のキーがあります: ${key}`);
		}
	}

	if (data.title === undefined || data.date === undefined) {
		throw new Error("フロントマターには title と date が必要です");
	}

	return {
		data: data as Metadata,
		content: lines.slice(end + 1).join("\n"),
	};
}
