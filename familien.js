// reiretapp.no/familien/#KODE, lenken i invitasjonen til et familiealbum. Har telefonen Reiret, åpner
// appen lenken selv, og ingen ser denne siden. Koden står etter #, så den sendes aldri hit.
// Appen finner invitasjonen selv når den er hentet herfra: Google Play tar med seg koden, og på iPhone
// ligger lenken på utklippstavlen (src/album/invitasjon-ved-start.ts).
const ua = navigator.userAgent;
const ios =
  /iPhone|iPad|iPod/.test(ua) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const telefon = ios ? 'ios' : /Android/.test(ua) ? 'android' : 'annet';
document.documentElement.dataset.telefon = telefon;

const koden = () =>
  location.hash
    .toUpperCase()
    .replace(/[^2-9A-HJ-NP-Z]/g, '')
    .slice(0, 12);

function visKoden() {
  const kode = koden();
  if (kode.length !== 12) return;
  document.querySelector('[data-apne]').href = `reiret://familie/bli-med?kode=${kode}`;
  document.querySelector('[data-kode]').textContent = `koden ${kode.match(/.{4}/g).join('-')}`;
  const play = new URL(document.querySelector('.merke-play').href);
  play.searchParams.set('referrer', `familie=${kode}`);
  document.querySelector('.merke-play').href = play;
}
visKoden();
addEventListener('hashchange', visKoden);

// Den som har vært i butikken og kommer tilbake, skal rett på det andre steget.
document.addEventListener('click', (e) => {
  if (!e.target.closest('.invitasjon .hent a')) return;
  document.documentElement.dataset.hentet = '';
  if (ios && koden().length === 12)
    navigator.clipboard?.writeText(`https://reiretapp.no/familien/#${koden()}`).catch(() => {});
});
