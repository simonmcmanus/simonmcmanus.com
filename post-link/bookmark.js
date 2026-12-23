// The bookmark button on the settings page. It only does anything once it is in the bookmarks bar.
const $ = (id) => document.getElementById(id);

$('bookmark').addEventListener('click', (event) => {
    event.preventDefault();
    $('bookmark-status').textContent = 'Drag it up to your bookmarks bar, then press it there.';
});

$('copy').addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText($('code').value);
        $('copy-status').textContent = 'Copied.';
    } catch (e) {
        $('code').focus();
        $('code').select();
        $('copy-status').textContent = 'The code is selected, so copy it from there.';
    }
});
