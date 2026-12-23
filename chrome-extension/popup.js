import { addLink, askAi, listLinks } from './api.js';
import * as browser from './browser.js';
import { cleanUrl, countTags, findSaved, splitTags, suggestTags } from './page.js';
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

const warnIfSaved = () => {
    const saved = findSaved(links, $('url').value);
    if (saved) warn(`You already posted this on ${new Date(saved.created).toLocaleDateString('en-GB', { dateStyle: 'long' })}.`);
    return Boolean(saved);
};

// A button loses the keyboard's place when it is switched off, so give it back.
const switchOn = (button) => {
    button.disabled = false;
    if (document.activeElement === document.body) button.focus();
};

// The sun climbs as the link gets its title, summary and tags.
const showProgress = () => {
    const filled = ['title', 'summary', 'tags'].filter((id) => $(id).value.trim()).length;
    raiseSun(filled / 3);
};

let page = { title: '', summary: '', author: '', image: '', keywords: '', text: '' };
let draftKey;
let siteTags = [];
let aiTags = [];
let beforeAi = null;
let links = [];

// Chrome closes the popup when you click away, so keep what was typed.
const saveDraft = () => browser.saveDraft(draftKey, Object.fromEntries(fields.map((id) => [id, $(id).value])));

const showSuggestions = () => {
    const tags = [...new Set([...aiTags, ...siteTags])].slice(0, aiTags.length ? 8 : 6);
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
    box.classList.remove('has-image');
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
    const apiKey = await browser.getKey();
    if (!apiKey) {
        $('no-key').hidden = false;
        $('settings').hidden = true;
        raiseSun(.5);
        return;
    }

    const opened = await browser.openPage();
    page = { ...page, ...opened.page };
    draftKey = `draft:${opened.address}`;

    const draft = await browser.getDraft(draftKey);
    const values = draft || { url: opened.address && cleanUrl(opened.address), title: page.title, summary: page.summary, tags: '' };
    fields.forEach((id) => { $(id).value = values[id]; });
    showSiteIcon(opened.icon);
    $('form').hidden = false;
    showProgress();

    $('ai').addEventListener('click', () => (beforeAi === null ? useAi(apiKey) : undoAi()));
    $('form').addEventListener('input', saveDraft);
    $('form').addEventListener('input', showProgress);
    $('tags').addEventListener('input', markChosen);
    $('url').addEventListener('change', () => {
        showSiteIcon();
        if (!warnIfSaved()) say('This also posts it to Bluesky.');
    });
    $('form').addEventListener('submit', (event) => {
        event.preventDefault();
        post(apiKey);
    });

    try {
        links = await listLinks();
        siteTags = suggestTags(page, countTags(links));
        showSuggestions();
        warnIfSaved();
    } catch (e) {
        warn('Could not load your existing links, so there are no tag suggestions. You can still post.');
    }
};

const setSummary = (summary) => {
    $('summary').value = summary;
    showProgress();
    saveDraft();
};

// Writes the summary out a word at a time, unless the device asks for less motion.
const writeOut = async (summary) => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const parts = summary.split(/(?<=\s)/);
        for (let count = 1; count < parts.length; count += 1) {
            $('summary').value = parts.slice(0, count).join('');
            await new Promise((done) => { setTimeout(done, 22); });
        }
    }
    setSummary(summary);
};

// Keeps the tags already there, and returns the ones that were new.
const addTags = (tags) => {
    const chosen = splitTags($('tags').value);
    const added = tags.filter((tag) => !chosen.includes(tag));
    $('tags').value = [...chosen, ...added].join(', ');
    return added;
};

const useAi = async (apiKey) => {
    if (!$('url').reportValidity()) return;
    const before = $('summary').value;
    $('ai').disabled = true;
    $('post').disabled = true;
    $('summary').readOnly = true;
    $('robot').hidden = true;
    $('ai-label').textContent = 'Reading the page';
    say('This can take a few seconds.');
    try {
        const markup = page.text ? [page.title, page.summary, page.text].join('\n').replace(/</g, ' ') : undefined;
        const answer = await askAi(apiKey, $('url').value.trim(), markup);
        const strong = splitTags(answer.strongTags.join(','));
        aiTags = [...strong, ...splitTags(answer.tags.join(','))];
        const added = addTags(strong);
        showSuggestions();
        await writeOut(answer.summary);
        beforeAi = { summary: before, added };
        $('ai-label').textContent = 'Undo the AI changes';
        if (!warnIfSaved()) warn('Check the summary and tags before you post.');
    } catch (e) {
        $('ai-label').textContent = 'Ask AI again';
        play($('card'), 'is-shaken');
        warn(e.name === 'TimeoutError' ? 'The AI took too long. You can still write your own.'
            : e instanceof TypeError ? 'Could not reach the site. Check your connection.' : e.message);
    }
    $('summary').readOnly = false;
    $('post').disabled = false;
    switchOn($('ai'));
};

const undoAi = () => {
    $('tags').value = splitTags($('tags').value).filter((tag) => !beforeAi.added.includes(tag)).join(', ');
    markChosen();
    setSummary(beforeAi.summary);
    beforeAi = null;
    $('ai-label').textContent = 'Ask AI again';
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
        await browser.removeDraft(draftKey);
        showPosted(link);
    } catch (e) {
        switchOn($('post'));
        $('form').classList.remove('is-posting');
        play($('card'), 'is-shaken');
        warn(e instanceof TypeError ? 'Could not reach the site. Check your connection, or whether your network blocks it.' : e.message);
    }
};

start();
