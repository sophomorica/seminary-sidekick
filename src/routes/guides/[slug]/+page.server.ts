import { error } from '@sveltejs/kit';
import { contentCache } from '#lib/server/contentCache.ts';
import { guidePath } from '#lib/config/guides.ts';
import { getGuide } from '#lib/server/posts.ts';
import type { PageServerLoad } from './$types';

export const prerender = false;

/** Later guides publish at /guides/<slug> without a new route file. */
export const load: PageServerLoad = async ({ params, setHeaders }) => {
	setHeaders(contentCache);
	// Guides with their own route (the parent guide at /doctrinal-mastery) are not served twice.
	if (guidePath(params.slug) !== '/guides/' + params.slug) error(404, 'Guide not found');
	const guide = await getGuide(params.slug);
	if (!guide) error(404, 'Guide not found');
	return { guide };
};
