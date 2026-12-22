/**
 * Promo-strip tags on store links, news posts, and the studio credit.
 */

import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { STUDIO_CREDIT } from '../src/lib/config/site';
import { ANDROID_URL, IOS_URL } from '../src/lib/config/store';
import { STORE_CAMPAIGN, tagDoctrinalGuideStoreLinks, withPromo } from '../src/lib/utils/promo';

const NEWS_SEED = 'supabase/seed/20261029_posts_content.sql';
const NEWS_SLUGS = [
	'1-0-8-ios-and-android',
	'flashcards-for-key-phrases',
	'class-play-steadier-on-iphone-1-0-11',
	'class-play-warmup-not-homework'
];

/** Body of one seeded post: from its slug row to the start of the next row. */
function seededBody(seed: string, slug: string) {
	const start = seed.indexOf('$post$' + slug + '$post$,');
	expect(start, slug).toBeGreaterThan(-1);
	const next = seed.indexOf('\n\t(\n', start);
	return seed.slice(start, next === -1 ? undefined : next);
}

function storeLink(store: 'ios' | 'android', medium: string) {
	return withPromo({
		href: store === 'ios' ? IOS_URL : ANDROID_URL,
		medium,
		campaign: STORE_CAMPAIGN,
		content: store,
		store
	});
}

test.describe('withPromo', () => {
	test('google play hides the tags inside referrer', () => {
		const href = storeLink('android', 'hero');
		const url = new URL(href);

		expect(url.searchParams.get('id')).toBe('com.seminarysidekick.app');
		expect(url.searchParams.get('referrer')).toBe(
			'utm_source=sidekick&utm_medium=hero&utm_campaign=get-the-app&utm_content=android'
		);
		expect(url.searchParams.get('utm_source')).toBeNull();
		expect(href).toContain(
			'referrer=utm_source%3Dsidekick%26utm_medium%3Dhero%26utm_campaign%3Dget-the-app%26utm_content%3Dandroid'
		);
	});

	test('app store keeps utm tags and a placement campaign token', () => {
		const href = storeLink('ios', 'hero');

		expect(href).toBe(
			'https://apps.apple.com/us/app/seminary-sidekick/id6780003239?utm_source=sidekick&utm_medium=hero&utm_campaign=get-the-app&utm_content=ios&ct=hero'
		);
		expect(new URL(href).searchParams.get('pt')).toBeNull();
	});

	test('studio credit is the ecosystem footer link', () => {
		expect(STUDIO_CREDIT.href).toBe(
			'https://narrowroadstudios.com?utm_source=sidekick&utm_medium=footer&utm_campaign=ecosystem'
		);
	});

	test('a play listing that already has a query keeps that query and adds referrer', () => {
		const href = withPromo({
			href: 'https://play.google.com/store/apps/details?id=com.example.app&hl=en',
			medium: 'web',
			campaign: 'doctrinal-mastery',
			source: 'narrowroadstudios',
			store: 'android'
		});
		const url = new URL(href);
		expect(url.searchParams.get('id')).toBe('com.example.app');
		expect(url.searchParams.get('hl')).toBe('en');
		expect(href).toContain('?id=com.example.app&hl=en&referrer=');
		expect(href).not.toContain('?referrer=');
		expect(url.searchParams.get('referrer')).toBe(
			'utm_source=narrowroadstudios&utm_medium=web&utm_campaign=doctrinal-mastery'
		);
	});

	test('doctrinal guide html tags bare store hrefs only', () => {
		const already = `${IOS_URL}?ct=nav`;
		const html = `<p><a href="${IOS_URL}">App Store</a> or <a href="${ANDROID_URL}">Google Play</a> <a href="${already}">nav</a></p>`;
		const out = tagDoctrinalGuideStoreLinks(html);
		expect(out).toContain(
			'href="https://apps.apple.com/us/app/seminary-sidekick/id6780003239?utm_source=narrowroadstudios&amp;utm_medium=web&amp;utm_campaign=doctrinal-mastery&amp;ct=doctrinal-mastery"'
		);
		expect(out).toContain(
			'href="https://play.google.com/store/apps/details?id=com.seminarysidekick.app&amp;referrer=utm_source%3Dnarrowroadstudios%26utm_medium%3Dweb%26utm_campaign%3Ddoctrinal-mastery"'
		);
		expect(out).toContain(`href="${already}"`);
		expect(out).not.toContain(`href="${IOS_URL}"`);
		expect(out).not.toContain(`href="${ANDROID_URL}"`);
		expect(out).not.toContain('pt=');
	});

	test('news posts use the news placement', () => {
		const ios = storeLink('ios', 'news');
		const android = storeLink('android', 'news');

		const seed = readFileSync(NEWS_SEED, 'utf8');
		for (const slug of NEWS_SLUGS) {
			const text = seededBody(seed, slug);
			expect(text, slug).toContain('](' + ios + ')');
			expect(text, slug).toContain('](' + android + ')');
			expect(text, slug).not.toContain('](' + IOS_URL + ')');
			expect(text, slug).not.toContain('](' + ANDROID_URL + ')');
		}
	});
});

test('homepage hero and footer store links carry their placement', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator(`a[href="${storeLink('ios', 'hero')}"]`)).toBeVisible();
	await expect(page.locator(`footer a[href="${storeLink('android', 'footer')}"]`)).toBeVisible();
	await expect(
		page.locator('footer').getByRole('link', { name: 'Made by Narrow Road Studios' })
	).toHaveAttribute('href', STUDIO_CREDIT.href);
});
