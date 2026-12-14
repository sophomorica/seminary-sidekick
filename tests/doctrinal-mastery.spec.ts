import { expect, test } from '@playwright/test';
import { ANDROID_URL, IOS_URL } from '../src/lib/config/store';

const articleIos =
	'https://apps.apple.com/us/app/seminary-sidekick/id6780003239?utm_source=narrowroadstudios&utm_medium=web&utm_campaign=doctrinal-mastery&ct=doctrinal-mastery';
const articleAndroid =
	'https://play.google.com/store/apps/details?id=com.seminarysidekick.app&referrer=utm_source%3Dnarrowroadstudios%26utm_medium%3Dweb%26utm_campaign%3Ddoctrinal-mastery';

test.describe('/doctrinal-mastery guide', () => {
	test('renders the guide from its posts row, evergreen', async ({ page }) => {
		const res = await page.goto('/doctrinal-mastery');
		expect(res?.status()).toBe(200);
		await expect(page).toHaveTitle(/Doctrinal Mastery for Parents/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(
			"Doctrinal mastery: a parent's guide"
		);
		await expect(
			page.getByRole('heading', { name: 'What is doctrinal mastery?' })
		).toBeVisible();
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			/\/doctrinal-mastery$/
		);
		// No blog framing: no date eyebrow, no back-to-news link inside the article.
		await expect(page.locator('article .eyebrow')).toHaveCount(0);
		await expect(page.locator('article a[href="/news"]')).toHaveCount(0);
	});

	test('article store links carry the doctrinal-mastery campaign', async ({ page }) => {
		await page.goto('/doctrinal-mastery');
		const article = page.locator('article');
		const ios = article.getByRole('link', { name: 'App Store' });
		const play = article.getByRole('link', { name: 'Google Play' });

		await expect(ios).toHaveAttribute('href', articleIos);
		await expect(play).toHaveAttribute('href', articleAndroid);

		const iosUrl = new URL(articleIos);
		expect(iosUrl.origin + iosUrl.pathname).toBe(IOS_URL);
		expect(iosUrl.pathname).toContain('id6780003239');
		expect(iosUrl.searchParams.get('ct')).toBe('doctrinal-mastery');
		expect(iosUrl.searchParams.get('pt')).toBeNull();

		const playUrl = new URL(articleAndroid);
		expect(playUrl.origin + playUrl.pathname).toBe(
			new URL(ANDROID_URL).origin + new URL(ANDROID_URL).pathname
		);
		expect(playUrl.searchParams.get('id')).toBe('com.seminarysidekick.app');
		expect(playUrl.search).toContain('&referrer=');
		expect(playUrl.search).not.toContain('?referrer=');
		expect(playUrl.searchParams.get('referrer')).toBe(
			'utm_source=narrowroadstudios&utm_medium=web&utm_campaign=doctrinal-mastery'
		);
		expect(articleAndroid).toContain(
			'referrer=utm_source%3Dnarrowroadstudios%26utm_medium%3Dweb%26utm_campaign%3Ddoctrinal-mastery'
		);
	});

	test('footer carries only the plain studio credit', async ({ page }) => {
		await page.goto('/doctrinal-mastery');
		const footer = page.locator('footer').last();
		await expect(
			footer.getByRole('link', { name: 'Made by Narrow Road Studios' })
		).toBeVisible();
		await expect(footer.getByRole('link', { name: 'Doctrinal mastery guide' })).toBeVisible();
	});

	test('sitemap lists the guide', async ({ request }) => {
		const body = await (await request.get('/sitemap.xml')).text();
		expect(body).toContain('/doctrinal-mastery</loc>');
	});
});
