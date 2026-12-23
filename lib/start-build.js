import request from 'superagent';

// Asks Netlify to rebuild the site. Anyone with the address can do that, so it is kept in Netlify's
// environment variables and not here, where the code is public.
export default async () => {
    if (!process.env.BUILD_HOOK_URL) throw new Error('BUILD_HOOK_URL is not set in Netlify');
    await request.post(process.env.BUILD_HOOK_URL);
};
