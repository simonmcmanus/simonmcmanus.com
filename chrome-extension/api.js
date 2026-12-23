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
    throw new Error(`The site answered ${response.status}. The link may still have been saved, so check the links page before you try again.`);
};
