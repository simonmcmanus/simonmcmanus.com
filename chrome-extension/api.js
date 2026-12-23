// Talks to the Netlify functions that store the links.
const API = 'https://simonmcmanus.netlify.app/.netlify/functions';

const sendLink = (apiKey, link) => fetch(`${API}/add-link`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
    body: JSON.stringify(link)
});

export const listLinks = async () => {
    const response = await fetch(`${API}/list-links`);
    if (!response.ok) throw new Error(`list-links returned ${response.status}`);
    return (await response.json()).filter(Boolean);
};

// Asks the site's url-summary function to read a page. The function fetches the page itself and
// falls back to "markup", so pages behind a login or a bot check still work.
export const askAi = async (url, markup) => {
    const response = await fetch(`${API}/url-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, markup }),
        signal: AbortSignal.timeout(45000)
    });
    if (!response.ok) {
        const reason = await response.text();
        throw new Error(/credit|quota/i.test(reason)
            ? 'The AI is out of OpenAI credits. You can still write your own.'
            : 'The AI could not read this page. You can still write your own.');
    }
    const answer = await response.json();
    // The AI names its own fields, so the tags can be under "tag" or "tags", as a list or as text.
    const tags = answer.tags || answer.tag || [];
    return { summary: String(answer.summary || '').trim(), tags: Array.isArray(tags) ? tags.join(',') : String(tags) };
};

// add-link answers 404 to a wrong key, and 400 "no-url" to a right key with an
// empty url. So an empty url checks the key without saving anything.
export const keyWorks = async (apiKey) => {
    const response = await sendLink(apiKey, { url: '' });
    if (response.status === 404) return false;
    if (response.status === 400) return true;
    throw new Error(`The site answered ${response.status}.`);
};

export const addLink = async (apiKey, link) => {
    const response = await sendLink(apiKey, link);
    if (response.ok) return;
    if (response.status === 404) {
        throw new Error('The site did not accept your key. Check it in Settings.');
    }
    if (response.status === 400) {
        const { error } = await response.json().catch(() => ({}));
        throw new Error(error || 'The site did not accept this link.');
    }
    // The link is stored before the rebuild starts, so a failure can come after it was saved.
    throw new Error(`The site had a problem, but may have saved it. Check your links page first.`);
};
