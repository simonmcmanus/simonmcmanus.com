// Everything the form needs from Chrome. The posting page on the site has its own version of
// this file, in post-link/, so the rest of the code can be shared.
import { readPage } from './page.js';

export const getKey = async () => (await chrome.storage.local.get('apiKey')).apiKey;
export const saveKey = (apiKey) => chrome.storage.local.set({ apiKey });

// Session storage lives in memory and is cleared when Chrome closes.
export const getDraft = async (name) => (await chrome.storage.session.get(name))[name];
export const saveDraft = (name, draft) => chrome.storage.session.set({ [name]: draft });
export const removeDraft = (name) => chrome.storage.session.remove(name);

// The page to post: its address, its icon, and what could be read from it.
export const openPage = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const address = /^https?:/.test(tab.url || '') ? tab.url : '';
    let page = { title: address && tab.title };
    if (address) {
        try {
            const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPage });
            page = result || page;
        } catch (e) {
            // Chrome doesn't let extensions read some pages. The tab's own title still works.
        }
    }
    return { address, icon: tab.favIconUrl, page };
};
