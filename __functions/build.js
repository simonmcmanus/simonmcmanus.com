import startBuild from '../lib/start-build.js';

// Rebuilds the site by hand. Saving a link, a note or the picks already does it.
export default async (req) => {
    if (req.headers.get('x-api-key') !== process.env.API_KEY) return new Response('', { status: 404 });
    try {
        await startBuild();
        return Response.json({});
    } catch (error) {
        console.log(error.message);
        return new Response('could not start a build', { status: 500 });
    }
};
