import { addLink, listLinks } from './api.js';
import { cleanUrl, countTags, findSaved, readPage, splitTags, suggestTags } from './page.js';

const $ = (id) => document.getElementById(id);
const fields = ['url', 'title', 'summary', 'tags'];
const say = (message) => { $('status').textContent = message; };

let page = { title: '', summary: '', author: '', image: '', keywords: '', text: '' };
let draftKey;

// Chrome closes the popup when you click away, so keep what was typed.
const saveDraft = () => chrome.storage.session.set({
    [draftKey]: Object.fromEntries(fields.map((id) => [id, $(id).value]))
});

const showSuggestions = (tags) => {
    const buttons = tags.map((tag) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = tag;
        button.addEventListener('click', () => {
            const chosen = splitTags($('tags').value);
            const next = chosen.includes(tag) ? chosen.filter((item) => item !== tag) : [...chosen, tag];
            $('tags').value = next.join(', ');
            markChosen();
            saveDraft();
        });
        return button;
    });
    $('suggestions').replaceChildren(...buttons);
    markChosen();
};

const markChosen = () => {
    const chosen = splitTags($('tags').value);
    [...$('suggestions').children].forEach((button) => {
        button.setAttribute('aria-pressed', chosen.includes(button.textContent));
    });
};

const start = async () => {
    const { apiKey } = await chrome.storage.local.get('apiKey');
    if (!apiKey) {
        $('form').hidden = true;
        say('Add your key first. ');
        const link = document.createElement('a');
        link.href = 'options.html';
        link.target = '_blank';
        link.textContent = 'Open settings';
        $('status').append(link);
        return;
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const isWebPage = /^https?:/.test(tab.url || '');
    draftKey = `draft:${tab.url}`;

    if (isWebPage) {
        page.title = tab.title || '';
        try {
            const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPage });
            page = result || page;
        } catch (e) {
            // Chrome doesn't let extensions read some pages. The tab's own title still works.
        }
    }

    const { [draftKey]: draft } = await chrome.storage.session.get(draftKey);
    const values = draft || { url: isWebPage ? cleanUrl(tab.url) : '', title: page.title, summary: page.summary, tags: '' };
    fields.forEach((id) => { $(id).value = values[id]; });

    $('form').addEventListener('input', saveDraft);
    $('tags').addEventListener('input', markChosen);
    $('form').addEventListener('submit', (event) => {
        event.preventDefault();
        post(apiKey);
    });

    try {
        const links = await listLinks();
        showSuggestions(suggestTags(page, countTags(links)));
        const saved = findSaved(links, $('url').value);
        if (saved) say(`You already posted this on ${new Date(saved.created).toLocaleDateString('en-GB', { dateStyle: 'long' })}.`);
    } catch (e) {
        say('Could not load your existing links, so there are no tag suggestions. You can still post.');
    }
};

const post = async (apiKey) => {
    $('post').disabled = true;
    say('Posting. Keep this open for a moment.');
    try {
        await addLink(apiKey, {
            url: $('url').value.trim(),
            title: $('title').value.trim(),
            summary: $('summary').value.trim(),
            tags: splitTags($('tags').value).join(','),
            author: page.author,
            image: page.image
        });
        await chrome.storage.session.remove(draftKey);
        $('form').hidden = true;
        say('Posted. It will be on the site once the rebuild finishes.');
    } catch (e) {
        $('post').disabled = false;
        say(e instanceof TypeError ? 'Could not reach the site. Check your connection, or whether your network blocks it.' : e.message);
    }
};

start();
