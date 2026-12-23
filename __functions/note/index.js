import { getStore } from '@netlify/blobs';

// Serves the sketch note images.
export default async(req) => {
    const path = new URL(req.url).pathname.replace('/note/', '');
    if (!path) return new Response('Path not specified', { status: 400 });

    try {
        // Opened for every request, because its access runs out. Kept from one request to the next, it works at first
        // and then every image fails until Netlify starts a new copy of this function.
        const store = getStore({ name: 'netlify-images' });
        const image = await store.getWithMetadata(path, { type: 'arrayBuffer' });
        if (!image) return new Response('Not found', { status: 404 });

        return new Response(image.data, {
            headers: {
                'Content-Type': image.metadata?.contentType || 'image/jpeg',
                'Cache-Control': 'public, max-age=31536000, immutable',
                // One copy for all of Netlify's servers, so that this rarely has to run.
                'Netlify-CDN-Cache-Control': 'public, durable, max-age=31536000, immutable',
            },
        });
    } catch (error) {
        console.error('Error serving image:', path, error);
        return new Response('Error serving image', { status: 500 });
    }
};
