import { defineEnvVars } from '@sveltejs/kit/env';

// Both stay optional with an empty-string fallback, matching the previous
// `env.PUBLIC_SUPABASE_* ?? ''` behaviour: callers already check for '' and
// fall back to bundled content when Supabase is not configured.
export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: { public: true, static: true, schema: (value) => value ?? '' },
	PUBLIC_SUPABASE_ANON_KEY: { public: true, static: true, schema: (value) => value ?? '' }
});
