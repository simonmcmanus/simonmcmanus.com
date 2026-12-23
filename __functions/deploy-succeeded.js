import bluesky from '../lib/bluesky.js';
import * as storage from './storage.js';

const isBluesky = (status) => (link) => link?.notify?.bluesky === status;

// Marks a set of links, matched by the time they were created.
const mark = (links, chosen, status) => {
    const created = new Set(chosen.map((link) => link.created));
    return links.map((link) => (created.has(link?.created) ? { ...link, notify: { ...link.notify, bluesky: status } } : link));
};

// Announces new links on Bluesky once the site has been published.
export default async (req, context) => {
    // Previews share the live list of links, so they must leave it alone.
    if (context.deploy.context !== 'production') return new Response('not the live site');

    // Marking the links first means two deploys that finish together can't both announce one.
    let waiting;
    await storage.update('links.json', (links) => {
        waiting = links.filter(isBluesky('pending'));
        return waiting.length ? mark(links, waiting, 'posting') : undefined;
    }, context);

    const posted = [];
    const failed = [];
    for (const link of waiting) {
        try {
            await bluesky(link);
            posted.push(link);
        } catch (error) {
            console.log('could not post to Bluesky', link.url, error);
            failed.push(link);
        }
    }

    // A link that failed waits for the next deploy.
    if (waiting.length) {
        await storage.update('links.json', (links) => mark(mark(links, posted, 'done'), failed, 'pending'), context);
    }
    return Response.json({ posted: posted.length, failed: failed.length });
};
