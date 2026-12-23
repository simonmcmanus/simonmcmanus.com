import { getStore } from '@netlify/blobs';
import * as storage from './storage.js';
export default async (req, context) => {
    const out = { deploy: context.deploy };
    try {
        const F = 'zz-strong-check.json';
        await storage.put(F, [0], context);
        out.after = await storage.get(F, context);
        out.fresh = true;
        for (let i = 1; i <= 8; i += 1) { await storage.update(F, (l) => [...l, i], context); if ((await storage.get(F, context)).at(-1) !== i) out.fresh = false; }
        out.race = await Promise.allSettled(['a', 'b', 'c'].map((x) => storage.update(F, (l) => [...l, x], context)));
        out.end = await storage.get(F, context);
        out.none = await storage.update(F, () => undefined, context);
        const s = getStore({ name: 'netlify-json', consistency: 'strong' });
        out.etag = (await s.getWithMetadata(F, { type: 'json' })).etag;
        out.wrong = await s.set(F, '[]', { onlyIfMatch: '"nope"' });
        out.links = (await storage.get('links.json', context)).length;
        await s.delete(F);
        out.gone = await storage.get(F, context);
    } catch (e) { out.error = String(e.stack); }
    return Response.json(out);
};
