import * as storage from './storage.js';
import build from '../lib/start-build.js';

// Which notes sit in the top row of Notes, and which parts of notes show on the home page.
// The page at /pick-notes/ saves them and scripts/update-picks.js builds the site with them.
const LIVE = 'picks.json';
const PREVIEW = 'picks-preview.json';

const isLive = (context) => context.deploy.context === 'production';

// Previews share the live site's storage, so they start from its choices but save to a file of their own.
const read = async (context) => {
    const own = isLive(context) ? null : await storage.get(PREVIEW, context);
    return own || storage.get(LIVE, context);
};

const answer = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// upload-image.mjs leaves some punctuation in a note's id
const isId = (value) => typeof value === 'string' && /^[\w$*+~.()'"!:@-]{1,300}$/.test(value);
const isPicture = (value) => typeof value === 'string' && /^[\w-]{1,100}$/.test(value);
const isBox = (box) => Array.isArray(box) && box.length === 4 && box.every((side) => Number.isFinite(side) && side >= 0)
    && box[2] <= 331 && box[2] > box[0] && box[3] > box[1];

// Keeps only the fields the site uses. Returns nothing if any of them are wrong.
const tidy = ({ top, extracts }) => {
    if (!Array.isArray(top) || !top.length || top.length > 5 || !top.every(isId) || new Set(top).size < top.length) return undefined;
    if (!Array.isArray(extracts) || extracts.length > 200) return undefined;
    const good = extracts.every((extract) => extract && isId(extract.note) && isBox(extract.box)
        && (extract.image === undefined || isPicture(extract.image))
        && typeof extract.words === 'string' && extract.words.trim() && extract.words.length <= 200
        && /^#[\da-f]{6}$/i.test(extract.ink));
    if (!good) return undefined;
    return {
        top,
        extracts: extracts.map(({ note, image, box, words, ink, big }) => ({
            note, image, box: box.map(Math.round), words: words.trim(), ink, big: big === true || undefined,
        })),
    };
};

const save = async (req, context) => {
    const body = await req.json().catch(() => null);
    const chosen = body && tidy(body);
    if (!chosen) return answer({ error: 'not-valid' }, 400);

    // Refuses choices made on top of an older set, so a forgotten tab can't undo newer ones.
    const before = await read(context);
    let clash = false;
    const picks = { ...chosen, saved: new Date().toISOString() };
    await storage.update(isLive(context) ? LIVE : PREVIEW, (stored) => {
        const current = stored || before;
        clash = (current?.saved || null) !== (body.basedOn || null);
        return clash ? undefined : picks;
    }, context);
    if (clash) return answer({ error: 'changed-elsewhere' }, 409);

    let rebuilding = false;
    if (isLive(context)) {
        try {
            await build();
            rebuilding = true;
        } catch (error) {
            console.log('saved the picks, but could not start a build', error);
        }
    }
    return answer({ picks, live: isLive(context), rebuilding });
};

export default async (req, context) => {
    try {
        if (req.method === 'GET') return answer({ picks: (await read(context)) || null, live: isLive(context) });
        if (req.headers.get('x-api-key') !== process.env.API_KEY) return new Response('', { status: 404 });
        if (req.method !== 'POST') return new Response('', { status: 405 });
        return await save(req, context);
    } catch (error) {
        console.log(error);
        return answer({ error: 'failed' }, 500);
    }
};
