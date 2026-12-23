import { keyWorks } from './api.js';
import { burst, play, raiseSun } from './scene.js';

const $ = (id) => document.getElementById(id);

chrome.storage.local.get('apiKey').then(({ apiKey }) => { $('key').value = apiKey || ''; });

$('form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const apiKey = $('key').value.trim();
    $('save').disabled = true;
    $('status').textContent = 'Checking the key.';
    try {
        if (await keyWorks(apiKey)) {
            await chrome.storage.local.set({ apiKey });
            raiseSun(1);
            burst();
            $('status').textContent = 'The key works and is saved. You can close this tab.';
        } else {
            play(document.querySelector('.card'), 'is-shaken');
            $('status').textContent = 'The site did not accept that key, so it was not saved.';
        }
    } catch (e) {
        $('status').textContent = e instanceof TypeError ? 'Could not reach the site. Check your connection, or whether your network blocks it.' : e.message;
    }
    $('save').disabled = false;
});
