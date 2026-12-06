// «Del Reiret»: delingsarket på telefonen (Web Share), ellers kopieres lenken. Knappene står
// skjult i HTML-en og vises først her, så ingen ser en knapp som ikke virker uten skript.
// `data-del` kan ha en egen side og `data-melding` en egen tekst («Send til ham» deler /til-deg/).
const ADRESSE = 'https://reiretapp.no/';
const TEKST = 'Svangerskapsappen for kommende fedre og partnere.';

function vis(knapp, tekst) {
  const etikett = knapp.querySelector('span');
  const for_ = knapp.dataset.tekst ?? etikett.textContent;
  knapp.dataset.tekst = for_;
  etikett.textContent = tekst;
  setTimeout(() => (etikett.textContent = for_), 2500);
}

for (const knapp of document.querySelectorAll('[data-del]')) {
  knapp.hidden = false;
  const url = new URL(knapp.dataset.del, ADRESSE).href;
  const text = knapp.dataset.melding ?? TEKST;
  knapp.addEventListener('click', async () => {
    if (navigator.share) {
      // Lukker man arket, kaster share en feil. Da skjer ingenting.
      await navigator.share({ title: 'Reiret', text, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      vis(knapp, 'Lenken er kopiert');
    } catch {
      vis(knapp, url);
    }
  });
}
