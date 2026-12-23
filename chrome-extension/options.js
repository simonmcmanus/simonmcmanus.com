import { keyWorks } from './api.js';
import { getKey, saveKey } from './browser.js';
import { burst, play, raiseSun } from './scene.js';

const $ = (id) => document.getElementById(id);

getKey().then((apiKey) => { $('key').value = apiKey || ''; });

$('form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const apiKey = $('key').value.trim();
    $('save').disabled = true;
    $('status').textContent = 'Checking the key.';
    try {
        if (await keyWorks(apiKey)) {
            await saveKey(apiKey);
            raiseSun(1);
            burst();
            $('status').textContent = `The key works and is saved. ${document.body.dataset.next}`;
        } else {
            play(document.querySelector('.card'), 'is-shaken');
            $('status').textContent = 'The site did not accept that key, so it was not saved.';
        }
    } catch (e) {
        $('status').textContent = e instanceof TypeError ? 'Could not reach the site. Check your connection, or whether your network blocks it.' : e.message;
    }
    $('save').disabled = false;
    if (document.activeElement === document.body) $('save').focus();
});
