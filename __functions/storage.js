// Netlify Storage adapter with the same interface as the original S3 module
// Requires Netlify's built-in storage API (@netlify/blobs)

import { getStore } from "@netlify/blobs";
import mime from "mime-types";


// Netlify serves a cached copy for up to a minute after a change unless a read asks for strong consistency.
// The site is rebuilt straight after a save, so an old copy would leave the new link or note out.
const openJson = (context) => getStore({ name: "netlify-json", context, consistency: "strong" });

export const get = async (filename, context) => openJson(context).get(filename, { type: "json" });

export const put = async (filename, contents, context) => {
    await openJson(context).set(filename, JSON.stringify(contents, null, 4), {
        metadata: { contentType: "application/json" },
    });
    return {
        ok: true,
        filename
    };
};

// Changes a file, starting again if it was changed since it was read. "change" gets the newest contents
// and returns the new ones, or nothing to leave the file alone. It can be called more than once, so it
// must not do anything else. A file that doesn't exist yet arrives as undefined. Two writes in the same
// instant can still both be accepted by Netlify, and the last one wins.
export const update = async (filename, change, context) => {
    const store = openJson(context);
    for (let attempt = 0; attempt < 5; attempt += 1) {
        const saved = await store.getWithMetadata(filename, { type: "json" });
        const data = saved?.data;
        const contents = change(data);
        if (!contents) return data;

        const { modified } = await store.set(filename, JSON.stringify(contents, null, 4), {
            metadata: { contentType: "application/json" },
            ...(saved ? { onlyIfMatch: saved.etag } : { onlyIfNew: true }),
        });
        if (modified) return contents;
    }
    throw new Error(`${filename} kept changing, so nothing was saved`);
};

export const upload = async (body, filename, contentType, context) => {
    const imageStore = getStore({ name: "netlify-images", context });
    const detected = contentType || mime.lookup(filename) || "application/octet-stream";
    await imageStore.set(filename, body, {
        metadata: { contentType: detected },
    });
    return {
        ok: true,
        filename,
        contentType: detected,
    };
};