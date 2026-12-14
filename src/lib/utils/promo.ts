import { ANDROID_URL, IOS_URL } from '../config/store';

/**
 * Promo-strip tags for outbound links.
 *
 * `utm_source` is this site. `utm_medium` is the placement. `utm_campaign`
 * names the effort. `utm_content` is the destination when a link has one.
 *
 * Google Play Install Referrer reads the tags from the `referrer` param, so
 * Play links encode them there. Apple drops `utm_*`. `ct` carries the placement.
 */

export const PROMO_SOURCE = 'sidekick';

/** Campaign for App Store and Google Play clicks. */
export const STORE_CAMPAIGN = 'get-the-app';

export type PromoStore = 'ios' | 'android';

export type PromoLink = {
	href: string;
	medium: string;
	campaign: string;
	content?: string;
	store?: PromoStore;
	/** Defaults to `PROMO_SOURCE`. The doctrinal-mastery guide passes its own. */
	source?: string;
	/** iOS campaign token. Defaults to `medium`, which is how nav, footer, and news links work. */
	ct?: string;
};

/** Tags for the store links inside the /doctrinal-mastery article. Other placements stay on `PROMO_SOURCE`. */
export const DOCTRINAL_GUIDE_STORE = {
	source: 'narrowroadstudios',
	medium: 'web',
	campaign: 'doctrinal-mastery'
} as const;

export function withPromo({
	href,
	medium,
	campaign,
	content,
	store,
	source,
	ct
}: PromoLink): string {
	const tags = new URLSearchParams({
		utm_source: source ?? PROMO_SOURCE,
		utm_medium: medium,
		utm_campaign: campaign
	});
	if (content) tags.set('utm_content', content);

	const url = new URL(href);

	if (store === 'android') {
		url.searchParams.set('referrer', tags.toString());
		return url.toString();
	}

	for (const [key, value] of tags) {
		url.searchParams.set(key, value);
	}

	if (store === 'ios') {
		// Apple drops utm_* before the install is attributed. `ct` is the
		// campaign token App Store Connect keeps, so it carries the placement.
		// TODO: add `pt` once an Apple provider token exists in this repo.
		url.searchParams.set('ct', ct ?? medium);
	}

	return preserveHostOnlyPath(href, url);
}

export function doctrinalGuideStoreHref(store: PromoStore): string {
	return withPromo({
		href: store === 'ios' ? IOS_URL : ANDROID_URL,
		source: DOCTRINAL_GUIDE_STORE.source,
		medium: DOCTRINAL_GUIDE_STORE.medium,
		campaign: DOCTRINAL_GUIDE_STORE.campaign,
		store,
		ct: store === 'ios' ? DOCTRINAL_GUIDE_STORE.campaign : undefined
	});
}

/** Rewrites exact bare store hrefs in trusted post HTML. Already-tagged hrefs are left alone. */
export function tagDoctrinalGuideStoreLinks(html: string): string {
	const replacements: Array<[string, string]> = [
		[IOS_URL, doctrinalGuideStoreHref('ios')],
		[ANDROID_URL, doctrinalGuideStoreHref('android')]
	];
	let out = html;
	for (const [bare, tagged] of replacements) {
		const attr = tagged.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
		out = out.replaceAll(`href="${bare}"`, `href="${attr}"`);
		out = out.replaceAll(`href='${bare}'`, `href='${attr}'`);
	}
	return out;
}

/** `new URL('https://example.com')` inserts a slash the input did not have. */
function preserveHostOnlyPath(href: string, url: URL): string {
	const serialized = url.toString();
	const hostStart = href.indexOf('://');
	if (hostStart === -1) return serialized;
	const pathStarted = href.indexOf('/', hostStart + 3) !== -1;
	if (!pathStarted && url.pathname === '/') return serialized.replace('/?', '?');
	return serialized;
}
