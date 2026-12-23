import { addLink, listLinks } from './api.js';
import { cleanUrl, countTags, findSaved, readPage, splitTags, suggestTags } from './page.js';
import { burst, play, raiseSun } from './scene.js';

const $ = (id) => document.getElementById(id);
const fields = ['url', 'title', 'summary', 'tags'];
const say = (message) => { $('status').textContent = message; };

// The robot turns up when there is something to look at before posting.
const warn = (message) => {
    say(message);
    $('robot').hidden = false;
    play($('robot'), 'is-waving');
};

// The sun climbs as the link gets its title, summary and tags.
const showProgress = () => {
    const filled = ['title', 'summary', 'tags'].filter((id) => $(id).value.trim()).length;
    raiseSun(filled / 3);
};

let page = { title: '', summary: '', author: '', image: '', keywords: '', text: '' };
let draftKey;

// Chrome closes the popup when you click away, so keep what was typed.
const saveDraft = () => chrome.storage.session.set({
    [draftKey]: Object.fromEntries(fields.map((id) => [id, $(id).value]))
});

const showSuggestions = (tags) => {
    const buttons = tags.map((tag, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.style.setProperty('--i', index);
        button.textContent = tag;
        button.addEventListener('click', () => {
            const chosen = splitTags($('tags').value);
            const next = chosen.includes(tag) ? chosen.filter((item) => item !== tag) : [...chosen, tag];
            $('tags').value = next.join(', ');
            markChosen();
            showProgress();
            play(button, 'is-picked');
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

const hostOf = (address) => {
    try {
        return new URL(address).hostname.replace(/^www\./, '');
    } catch (e) {
        return '';
    }
};

// The site's own icon, or its first letter, like the cards on the links page.
const showSiteIcon = (address) => {
    const box = $('site-icon');
    box.textContent = hostOf($('url').value).charAt(0).toUpperCase();
    if (!address) return;
    const image = new Image();
    image.alt = '';
    image.addEventListener('load', () => {
        box.replaceChildren(image);
        box.classList.add('has-image');
    });
    image.src = address;
};

const showPosted = (link) => {
    $('form').hidden = true;
    $('settings').hidden = true;
    $('posted-host').textContent = hostOf(link.url);
    $('posted-title').textContent = link.title;
    $('posted').hidden = false;
    $('heading').textContent = 'Posted!';
    document.body.classList.add('is-posted');
    $('heading').focus();
    raiseSun(1);
    burst();
};

const start = async () => {
    const { apiKey } = await chrome.storage.local.get('apiKey');
    if (!apiKey) {
        $('no-key').hidden = false;
        $('settings').hidden = true;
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
    showSiteIcon(tab.favIconUrl);
    $('form').hidden = false;
    showProgress();

    $('form').addEventListener('input', saveDraft);
    $('form').addEventListener('input', showProgress);
    $('tags').addEventListener('input', markChosen);
    $('form').addEventListener('submit', (event) => {
        event.preventDefault();
        post(apiKey);
    });

    try {
        const links = await listLinks();
        showSuggestions(suggestTags(page, countTags(links)));
        const saved = findSaved(links, $('url').value);
        if (saved) warn(`You already posted this on ${new Date(saved.created).toLocaleDateString('en-GB', { dateStyle: 'long' })}.`);
    } catch (e) {
        warn('Could not load your existing links, so there are no tag suggestions. You can still post.');
    }
};

const post = async (apiKey) => {
    $('post').disabled = true;
    $('robot').hidden = true;
    $('form').classList.add('is-posting');
    say('Posting. Keep this open for a moment.');
    try {
        const link = {
            url: $('url').value.trim(),
            title: $('title').value.replace(/\s+/g, ' ').trim(),
            summary: $('summary').value.trim(),
            tags: splitTags($('tags').value).join(','),
            author: page.author,
            image: page.image
        };
        await addLink(apiKey, link);
        await chrome.storage.session.remove(draftKey);
        showPosted(link);
    } catch (e) {
        $('post').disabled = false;
        $('form').classList.remove('is-posting');
        play($('card'), 'is-shaken');
        warn(e instanceof TypeError ? 'Could not reach the site. Check your connection, or whether your network blocks it.' : e.message);
    }
};

start();
