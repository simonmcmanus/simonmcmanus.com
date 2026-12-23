import * as storage from './storage.js';
import { searchTags } from '../lib/get-tags.js';

// Lists the tags in use. A "search" header, such as "java,css", narrows the list.
export default async(req, context) => {
    try {
        const tags = await storage.get('tags.json', context);
        const search = (req.headers.get('search') || '').toLowerCase();
        const found = search
            ? searchTags(tags, search.split(','))
            : [...new Set(tags.map((tag) => tag.trim()))];

        return Response.json(found);
    } catch (e) {
        console.log(e);
        return new Response(e.message, { status: 500 });
    }
}
