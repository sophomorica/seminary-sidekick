import { error, redirect } from '@sveltejs/kit';
import { contentCache } from '#lib/server/contentCache.ts';
import { getNews } from '#lib/server/posts.ts';
import type { PageServerLoad } from './$types';

export const prerender = false;

// The guide used to live at this news URL. #39 moved it to /doctrinal-mastery.
const MOVED_GUIDE_SLUG = 'doctrinal-mastery-a-parents-guide';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	if (params.slug === MOVED_GUIDE_SLUG) redirect(301, '/doctrinal-mastery');
	setHeaders(contentCache);
	const post = await getNews(params.slug);
	if (!post) error(404, `No post found at /news/${params.slug}`);
	return { post };
};
