/** 記事のファイル名（2026-12-31-review-2026.md）を URL のスラッグ（2026/12/31/review-2026）に変換する */
export function filenameToSlug(filename: string): string {
	return filename
		.replace(/\.md$/, "")
		.replace(/(\d+)-(\d+)-(\d+)-([\w|-]+)/, "$1/$2/$3/$4");
}
