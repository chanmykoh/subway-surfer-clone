// Registers the service worker and runs the install button on the start screen.
{
const button = document.getElementById('install'), sheet = document.getElementById('installhelp'), done = document.getElementById('installdone');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let offer = null;

if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(e => console.warn('Offline play is unavailable:', e)));

// Chrome, Edge and Android browsers hand over an install prompt to show later.
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; if (!installed) button.hidden = false; });
addEventListener('appinstalled', () => { offer = null; button.hidden = true; });
// iPhone and iPad have no prompt, so the button explains the steps instead.
if (apple && !installed) button.hidden = false;

button.addEventListener('click', async () => {
  if (!offer) { sheet.hidden = false; done.focus({ preventScroll: true }); return; }
  const o = offer; offer = null; button.hidden = true;
  await o.prompt();
});
done.addEventListener('click', () => { sheet.hidden = true; });
}
