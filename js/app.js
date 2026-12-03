import '@studio/eleventy-preset/uswds';
import './listings.js';
import './search.js';
import './cards.js';
document.addEventListener('click', (event) => {
  if (!event.target.closest('.return-to-top')) return;
  event.preventDefault();
  const options = { top: 0, left: 0 };
  window.scrollTo(options);
  document.documentElement.scrollTo(options);
  document.body.scrollTo?.(options);
});
