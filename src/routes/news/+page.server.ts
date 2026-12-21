import { contentCache } from '#lib/server/contentCache.ts';
import { listNews } from '#lib/server/posts.ts';
import type { PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ setHeaders }) => {
	setHeaders(contentCache);
	return { posts: await listNews() };
};
