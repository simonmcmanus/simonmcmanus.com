// Talks to the Netlify functions that store the links. The posting page is on the same site as them.
const SITE = window.location.protocol === 'chrome-extension:' ? 'https://simonmcmanus.netlify.app' : '';
const API = `${SITE}/.netlify/functions`;

const WRONG_KEY = 'The site did not accept your key. Check it in Settings.';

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

// Asks the site's url-summary function to read a page. Sending the page's text as "markup"
// means pages behind a login or a bot check still work. Without it, the function fetches the page.
export const askAi = async (apiKey, url, markup) => {
    const response = await fetch(`${API}/url-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
        body: JSON.stringify({ url, markup }),
        signal: AbortSignal.timeout(45000)
    });
    if (response.status === 404) throw new Error(WRONG_KEY);
    if (!response.ok) {
        const reason = await response.text();
        const problem = /credit|quota/i.test(reason) ? 'The AI has run out of credit.'
            : /api.?key|authentication/i.test(reason) ? 'The AI needs a working key in Netlify.'
            : 'The AI could not read this page.';
        throw new Error(`${problem} You can still write your own.`);
    }
    const answer = await response.json();
    if (!answer.summary) throw new Error('The AI found too little here to sum up. You can still write your own.');
    return { summary: answer.summary.trim(), tags: answer.tags || [], strongTags: answer.strongTags || [] };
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
        throw new Error(WRONG_KEY);
    }
    if (response.status === 400) {
        const { error } = await response.json().catch(() => ({}));
        throw new Error(error || 'The site did not accept this link.');
    }
    // The link is stored before the rebuild starts, so a failure can come after it was saved.
    throw new Error(`The site had a problem, but may have saved it. Check your links page first.`);
};
