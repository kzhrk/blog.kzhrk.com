import { format, parseISO } from "date-fns";
import type { Post, PostSummary } from "@/types";
import { parseFrontmatter } from "./frontmatter";
import { parseMarkdown } from "./markdown";
import { postFilenames, postFiles } from "./postFiles";
import { filenameToSlug } from "./slug";

function slugToFilename(slug: string): string {
	return slug.replace(/\//g, "-");
}

function formatDate(date: string): string {
	return format(parseISO(date), "yyyy年M月d日");
}

export async function getPost(slug: string): Promise<Post | null> {
	const file = postFiles[`${slugToFilename(slug)}.md`];
	if (file === undefined) return null;

	try {
		const { data: metadata, content } = parseFrontmatter(file);

		const html = await parseMarkdown(content);
		const path = `/${slug}`;

		return {
			metadata,
			content,
			html,
			path,
			slug,
			formattedDate: formatDate(metadata.date),
		};
	} catch {
		return null;
	}
}

export async function getAllPosts(): Promise<PostSummary[]> {
	try {
		const posts: PostSummary[] = [];

		for (const file of postFilenames.toReversed()) {
			const { data: metadata } = parseFrontmatter(postFiles[file]);

			const slug = filenameToSlug(file);
			posts.push({
				...metadata,
				path: `/${slug}`,
				slug,
				formattedDate: formatDate(metadata.date),
			});
		}

		return posts;
	} catch (error) {
		console.error("Error reading posts directory:", error);
		return [];
	}
}

export async function getAllTags(): Promise<string[]> {
	const posts = await getAllPosts();
	const tagSet = new Set<string>();

	for (const post of posts) {
		if (post.tags) {
			for (const tag of post.tags) {
				tagSet.add(tag);
			}
		}
	}

	return Array.from(tagSet);
}

export function getDescription(content: string): string {
	return `${content
		.replace(/##(#+)?\s/g, "")
		.replace(/```(\w+)?(\r\n|\n|\r)/g, "")
		.substring(0, 100)}...`;
}
