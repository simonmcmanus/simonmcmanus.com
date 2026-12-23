// The posting page's version of chrome-extension/browser.js.
const KEY = 'post-link-key';

export const getKey = async () => localStorage.getItem(KEY);
export const saveKey = async (apiKey) => localStorage.setItem(KEY, apiKey);

export const getDraft = async (name) => JSON.parse(sessionStorage.getItem(name));
export const saveDraft = async (name, draft) => sessionStorage.setItem(name, JSON.stringify(draft));
export const removeDraft = async (name) => sessionStorage.removeItem(name);

// The bookmark puts the address and title after a #, which browsers never send to the server.
// Any site can link here with made-up values, so they only ever fill in the form.
export const openPage = async () => {
    const given = new URLSearchParams(window.location.hash.slice(1));
    const url = (given.get('url') || '').trim();
    const address = /^https?:\/\//i.test(url) && URL.canParse(url) ? url : '';
    return { address, page: { title: (given.get('title') || '').trim().slice(0, 300) } };
};

// The key is added in another tab, so carry on here once it is saved.
window.addEventListener('storage', ({ key }) => { if (key === KEY) window.location.reload(); });
window.addEventListener('hashchange', () => window.location.reload());
