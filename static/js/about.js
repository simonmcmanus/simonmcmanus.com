// Adds the dots of someone typing to each answer, and a last question for the reader to ask.
import { make } from './site.js';

document.querySelectorAll('.question dd .bubble').forEach((bubble) => bubble.append(make('<i class="typing" aria-hidden="true"><b></b><b></b><b></b></i>')));

const email = document.querySelector('.email').href;
const form = make(`<form class="entry ask"><span class="entry-icon" data-icon="note" aria-hidden="true"><img alt="" src="/icons/doodles/note.webp" width="54" height="54"></span>
    <label for="ask">Something else?</label>
    <div><input id="ask" type="text" autocomplete="off" placeholder="Type your question"><button class="button">Put it in an email</button></div></form>`);
form.addEventListener('submit', (event) => {
    event.preventDefault();
    const question = form.querySelector('input').value.trim();
    location.href = email + (question ? `?subject=${encodeURIComponent(question)}` : '');
});
document.querySelector('.questions').after(form);
document.dispatchEvent(new Event('timeline'));
