import type { Config } from '@sveltejs/adapter-vercel';
import { error } from '@sveltejs/kit';
import { DOCTRINAL_MASTERY_GUIDE } from '#lib/config/guides.ts';
import { getRemotePost } from '#lib/server/posts.ts';
import { tagDoctrinalGuideStoreLinks } from '#lib/utils/promo.ts';
import type { PageServerLoad } from './$types';

export const prerender = false;
export const config: Config = { isr: { expiration: 300 } };

/** The guide's words come from its live posts row; no live row means 404. */
export const load: PageServerLoad = async () => {
	const guide = await getRemotePost(DOCTRINAL_MASTERY_GUIDE.slug);
	if (!guide) throw error(404, 'Guide not found');
	return {
		title: guide.title,
		summary: guide.excerpt,
		html: tagDoctrinalGuideStoreLinks(guide.html)
	};
};
