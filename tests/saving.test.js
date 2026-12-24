// Saving links, notes and picks, and the key that protects them. Everything here is pretend: see site.js.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import sharp from 'sharp';
import { launch, openTab } from './browser.js';
import { KEY, headersFor, open, outside, reset, run, store } from './site.js';

const OLD = { url: 'https://example.com/old', title: 'Old', tags: 'css,testing', summary: '', created: '2020-01-01T00:00:00.000Z', notify: { bluesky: 'done' } };
const NEW = { url: 'https://example.com/new', title: 'New', tags: 'css', summary: 'A new page.' };
const EXTRACT = { note: 'a-note', box: [10, 10, 100, 60], words: 'Some words', ink: '#123456' };

const send = (body, key = KEY) => new Request('http://127.0.0.1/', {
    method: 'POST', headers: key ? { 'x-api-key': key } : {}, body: typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body),
});

let site;
let browser;
before(async () => { [site, browser] = await Promise.all([open(), launch()]); });
after(async () => { await browser?.close(); site?.close(); });
beforeEach(() => {
    reset();
    store.write('links.json', [OLD]);
    store.write('notes.json', []);
});

describe('without the right key', () => {
    const attempts = {
        'add-link': NEW,
        'note-picks': { top: ['a-note'], extracts: [EXTRACT], basedOn: null },
        'upload-image': 'a picture',
        'url-summary': { url: NEW.url, markup: 'words '.repeat(100) },
        build: {},
    };
    for (const [name, body] of Object.entries(attempts)) {
        test(`${name} does nothing`, async () => {
            const saved = store.everything();
            for (const key of [null, '', 'undefined', 'the-wrong-key']) assert.equal((await run(name, send(body, key))).status, 404);
            assert.equal(store.everything(), saved);
            assert.deepEqual(outside, { builds: 0, posts: [], refused: [] });
        });
    }

    test('everything is still locked if the key is missing from Netlify', async () => {
        delete process.env.API_KEY;
        try {
            for (const [name, body] of Object.entries(attempts)) assert.equal((await run(name, send(body, null))).status, 404, name);
        } finally {
            process.env.API_KEY = KEY;
        }
    });
});

describe('links', () => {
    test('a new link is saved with its tags, and the site is rebuilt', async () => {
        assert.equal((await run('add-link', send(NEW))).status, 200);
        const [old, link] = store.read('links.json');
        assert.deepEqual(old, OLD);
        assert.partialDeepStrictEqual(link, { ...NEW, notify: { bluesky: 'pending' } });
        assert.deepEqual(store.read('tags.json'), ['css', 'testing', 'css']);
        assert.equal(outside.builds, 1);
    });

    test('a link that is already there, or has no address, is refused', async () => {
        for (const url of [OLD.url, '']) assert.equal((await run('add-link', send({ ...NEW, url }))).status, 400);
        assert.deepEqual(store.read('links.json'), [OLD]);
        assert.equal(outside.builds, 0);
    });

    test('two links posted at the same moment are both kept', async () => {
        await Promise.all([1, 2].map((n) => run('add-link', send({ ...NEW, url: `${NEW.url}/${n}` }))));
        assert.deepEqual(store.read('links.json').map(({ url }) => url).sort(), [`${NEW.url}/1`, `${NEW.url}/2`, OLD.url]);
    });

    test('a new link goes to Bluesky once, and only from the live site', async () => {
        await run('add-link', send(NEW));
        await run('deploy-succeeded', undefined, 'deploy-preview');
        assert.equal(outside.posts.length, 0);
        await run('deploy-succeeded');
        await run('deploy-succeeded');
        assert.deepEqual(outside.posts, [`${NEW.title} ${NEW.url} #css`]);
        assert.equal(store.read('links.json')[1].notify.bluesky, 'done');
    });
});

describe('notes', () => {
    test('an uploaded note is saved in three sizes, and the site is rebuilt', async () => {
        const picture = await sharp({ create: { width: 600, height: 800, channels: 3, background: '#fff' } }).jpeg().toBuffer();
        const request = send(picture);
        Object.entries({ title: 'A talk', speaker: 'Someone', event: 'FFConf', tags: 'css' }).forEach(([name, value]) => request.headers.set(name, value));
        assert.equal((await run('upload-image', request)).status, 200);
        assert.partialDeepStrictEqual(store.read('notes.json'), [{ title: 'A talk', speaker: 'Someone', ev: 'FFConf' }]);
        assert.equal(store.names().filter((name) => name.includes('netlify-images')).length, 3);
        assert.equal(outside.builds, 1);
    });

    test('picks that would break the site are refused', async () => {
        const good = { top: ['a-note'], extracts: [EXTRACT], basedOn: null };
        const bad = [{ top: [] }, { top: ['a', 'a'] }, { top: ['<b>'] }, { extracts: [{ ...EXTRACT, words: ' ' }] }, { extracts: [{ ...EXTRACT, box: [100, 10, 10, 60] }] }, { extracts: [{ ...EXTRACT, ink: 'red' }] }];
        for (const change of bad) assert.equal((await run('note-picks', send({ ...good, ...change }))).status, 400, JSON.stringify(change));
        assert.equal(store.read('picks.json'), undefined);
    });

    test('a forgotten tab can not undo newer picks', async () => {
        const save = (top, basedOn) => run('note-picks', send({ top: [top], extracts: [], basedOn }));
        const { picks } = await (await save('first', null)).json();
        assert.equal((await save('forgotten', null)).status, 409);
        assert.equal((await save('second', picks.saved)).status, 200);
        assert.deepEqual(store.read('picks.json').top, ['second']);
    });

    test('a preview keeps its picks to itself', async () => {
        const live = { top: ['live'], extracts: [], saved: '2026-01-01T00:00:00.000Z' };
        store.write('picks.json', live);
        const response = await run('note-picks', send({ top: ['preview'], extracts: [], basedOn: live.saved }), 'deploy-preview');
        assert.equal(response.status, 200);
        assert.deepEqual(store.read('picks.json'), live);
        assert.equal(outside.builds, 0);
    });
});

describe('the private pages', () => {
    // A tab in a browser that has the key, or doesn't.
    const visit = async (t, path, key = KEY) => {
        const tab = await openTab(browser, site);
        t.after(tab.close);
        if (key) await tab.page.addInitScript((value) => localStorage.setItem('post-link-key', value), key);
        await tab.page.goto(site.url + path);
        return tab;
    };
    const says = (page, words) => page.locator('#status', { hasText: words }).waitFor();
    const given = `/post-link/#${new URLSearchParams({ url: `${NEW.url}?utm_source=x`, title: NEW.title })}`;

    test('nothing else may run in them, frame them or list them', () => {
        for (const path of ['/post-link/', '/post-link/settings/', '/pick-notes/']) {
            const headers = headersFor(path);
            for (const rule of ["default-src 'none'", "script-src 'self'", "connect-src 'self'", "frame-ancestors 'none'"]) {
                assert.ok(headers['Content-Security-Policy']?.split('; ').includes(rule), `${path} needs ${rule}`);
            }
            assert.match(headers['X-Robots-Tag'], /noindex/);
        }
    });

    test('the form fills itself in and posts a link', async (t) => {
        const { page, problems } = await visit(t, given);
        await page.locator('#form').waitFor();
        assert.equal(await page.inputValue('#url'), NEW.url);
        assert.equal(await page.inputValue('#title'), NEW.title);
        assert.deepEqual(store.read('links.json'), [OLD], 'opening the form must not post anything');
        await page.fill('#summary', NEW.summary);
        await page.fill('#tags', 'CSS, web design');
        await page.click('#post');
        await page.locator('#posted').waitFor();
        assert.partialDeepStrictEqual(store.read('links.json')[1], { ...NEW, tags: 'css,web-design' });
        assert.deepEqual(problems, []);
    });

    test('the form says so when the key is wrong, and keeps what was typed', async (t) => {
        const { page } = await visit(t, given, 'the-wrong-key');
        await page.click('#post');
        await says(page, 'did not accept your key');
        assert.equal(await page.inputValue('#title'), NEW.title);
        assert.deepEqual(store.read('links.json'), [OLD]);
    });

    test('an address that is really a script is left out of the form', async (t) => {
        const { page } = await visit(t, `/post-link/#${new URLSearchParams({ url: 'javascript:alert(1)', title: 'x' })}`);
        await page.locator('#form').waitFor();
        assert.equal(await page.inputValue('#url'), '');
    });

    test('settings only keeps a key that works, and checking it saves no link', async (t) => {
        const { page } = await visit(t, '/post-link/settings/', null);
        const kept = () => page.evaluate(() => localStorage.getItem('post-link-key'));
        await page.fill('#key', 'the-wrong-key');
        await page.click('#save');
        await says(page, 'did not accept that key');
        assert.equal(await kept(), null);
        await page.fill('#key', KEY);
        await page.click('#save');
        await says(page, 'The key works');
        assert.equal(await kept(), KEY);
        assert.deepEqual(store.read('links.json'), [OLD]);
    });

    test('choosing notes saves the new order', async (t) => {
        const { page, problems } = await visit(t, '/pick-notes/');
        await page.locator('#picker').waitFor();
        const order = () => page.$$eval('#top [data-item]', (notes) => notes.map((note) => note.dataset.item.replace('top-', '')));
        const [first, second, ...rest] = await order();
        await page.locator(`[data-focus="right-${first}"]`).click();
        await page.click('#save');
        await says(page, 'Saved. Your site will show it');
        assert.deepEqual(store.read('picks.json').top, [second, first, ...rest]);
        assert.ok(store.read('picks.json').extracts.length, 'the home page extracts are saved too');
        assert.equal(outside.builds, 1);
        await page.reload();
        await page.locator('#picker').waitFor();
        assert.deepEqual(await order(), [second, first, ...rest]);
        assert.deepEqual(problems, []);
    });
});
