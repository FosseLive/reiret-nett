// Kjøp med Vipps på reiretapp.no: kjøpssiden, takkesiden, og innloggingen, abonnementet og «Si
// opp» på /abonnement. Ett skript for de tre sidene, valgt med data-side. Det bygges bare med
// VIPPS_APEN=1, og scripts/nett/bygg.mjs setter inn adressen til Supabase. Kallene går til
// funksjonen supabase/functions/vipps. Tekstene står i HTML-en, utenom det som kommer fra svarene.
const API = 'https://sfxxnisneospalfijczz.supabase.co/functions/v1/vipps';
/** Økta fra innloggingen med Vipps. Den varer i 30 minutter og forsvinner når fanen lukkes. */
const OKT = 'reiret-vipps-okt';

/** Svar som ikke er ok fra funksjonen, med statusen og koden (`feil`). Nettfeil er andre feil. */
class Svarfeil extends Error {
  constructor(status, kode) {
    super(kode ?? 'feil');
    this.status = status;
  }
}

async function kall(kropp) {
  const svar = await fetch(API, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(kropp),
    signal: AbortSignal.timeout?.(20000),
  });
  const data = await svar.json().catch(() => ({}));
  if (!svar.ok) throw new Svarfeil(svar.status, data.feil);
  return data;
}

const side = document.querySelector('[data-side]');

/** Viser blokken med data-tilstand lik `navn` og skjuler de andre. */
function vis(navn) {
  for (const blokk of side.querySelectorAll('[data-tilstand]')) {
    blokk.hidden = blokk.dataset.tilstand !== navn;
  }
}

const pause = (ms) => new Promise((ferdig) => setTimeout(ferdig, ms));
/** «18. desember 2026», med harde mellomrom så datoen ikke deles over to linjer. */
const dato = (iso) =>
  new Intl.DateTimeFormat('nb-NO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
    .format(new Date(iso))
    .replaceAll(' ', ' ');
const kroner = (ore) => `${(ore / 100).toLocaleString('nb-NO')} kr`;
/** Dagens dato i Oslo, «2026-12-29». */
const iDag = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' });

function kjop() {
  const skjema = side.querySelector('form');
  const knapp = skjema.querySelector('button');
  const under = skjema.querySelector('.under');
  const ledetekst = under.textContent;
  const melding = skjema.querySelector('[data-melding]');

  const oppdater = () => {
    const valgt = skjema.querySelector('[name=plan]:checked').dataset;
    skjema.querySelector('#trekk').textContent = valgt.trekk;
    skjema.querySelector('#deretter').textContent = valgt.deretter;
  };
  const klar = () => {
    knapp.disabled = false;
    under.textContent = ledetekst;
    oppdater();
    // Datoene for påminnelsen og det første trekket, regnet fra i dag.
    for (const el of skjema.querySelectorAll('[data-om]')) {
      const dag = new Date(Date.parse(iDag()) + el.dataset.om * 24 * 60 * 60 * 1000);
      el.textContent = dag.toLocaleDateString('nb-NO', {
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      });
    }
  };
  skjema.addEventListener('change', oppdater);
  klar();

  skjema.addEventListener('submit', async (e) => {
    e.preventDefault();
    melding.hidden = true;
    knapp.disabled = true;
    under.textContent = 'Åpner Vipps …';
    try {
      // Albumet er et eget produkt, og alltid årlig. Det er den tredje knappen i skjemaet.
      const album = skjema.elements.plan.value === 'album';
      const { url } = await kall({
        handling: 'kjop',
        plan: album ? 'ar' : skjema.elements.plan.value,
        ...(album && { produkt: 'album' }),
        samtykke: skjema.dataset.samtykke,
      });
      location.assign(url);
    } catch {
      melding.hidden = false;
      melding.scrollIntoView({ block: 'nearest' });
      klar();
    }
  });
  // Går kunden tilbake fra Vipps, kan nettleseren vise siden slik den var da han trykket.
  addEventListener('pageshow', (e) => e.persisted && klar());
}

/**
 * Takkesiden spør om avtalen er godkjent, og venter så lenge Vipps ikke har svart. Webhooken og
 * nattjobben aktiverer avtalen uansett, så siden gir opp etter et halvt minutt.
 */
async function takk() {
  const adresse = new URLSearchParams(location.search);
  const ref = adresse.get('ref');
  // Lenken i bekreftelsen på e-post har ingen referanse.
  if (!ref) return vis(adresse.get('vare') === 'album' ? 'klar-album' : 'klar');
  for (let forsok = 0; forsok < 15; forsok++) {
    try {
      const { status, produkt } = await kall({ handling: 'avtale', ref });
      // Eldre svar har ikke produkt, og er alltid Reiret.
      const album = produkt === 'album' ? '-album' : '';
      if (status === 'ACTIVE') return vis(`klar${album}`);
      if (status === 'DOBBEL') return vis(`dobbel${album}`);
      if (status !== 'PENDING') return vis('avbrutt');
    } catch (e) {
      if (e.status === 404) return vis('klar');
    }
    await pause(2000);
  }
  vis('treg');
}

function lesOkt() {
  try {
    return sessionStorage.getItem(OKT);
  } catch {
    return null;
  }
}
function lagreOkt(okt) {
  try {
    if (okt) sessionStorage.setItem(OKT, okt);
    else sessionStorage.removeItem(OKT);
  } catch {
    // Uten sessionStorage varer innloggingen til siden lastes på nytt.
  }
}

const PLAN = {
  maned: ['Månedsabonnement', 'i måneden'],
  ar: ['Årsabonnement', 'i året'],
};

function abonnement() {
  const feil = new URLSearchParams(location.search).get('feil');
  const fraVipps = location.hash.startsWith('#okt=') ? location.hash.slice(5) : null;
  // Økta og feilen skal ikke bli stående i adressen, historikken eller et bokmerke.
  if (fraVipps || feil) history.replaceState(null, '', location.pathname);
  if (fraVipps) lagreOkt(fraVipps);
  let okt = fraVipps || lesOkt();

  const loggInn = side.querySelector('[data-logg-inn]');
  const liste = side.querySelector('[data-avtaler]');
  const melding = side.querySelector('[data-melding]');

  function ute(grunn) {
    for (const p of side.querySelectorAll('[data-feil]')) p.hidden = p.dataset.feil !== grunn;
    vis('ute');
  }
  function loggUt(grunn) {
    okt = null;
    lagreOkt(null);
    ute(grunn);
  }
  const ledig = () => {
    loggInn.disabled = false;
    loggInn.removeAttribute('aria-busy');
  };

  function lag(type, tekst, klasse) {
    const el = document.createElement(type);
    el.textContent = tekst;
    if (klasse) el.className = klasse;
    return el;
  }
  function kort(a) {
    const [navn, per] = PLAN[a.plan] ?? PLAN.maned;
    const album = a.produkt === 'album';
    const el = lag('article', '', 'avtale');
    el.append(
      lag('h3', album ? 'Albumet' : navn),
      lag('p', `${kroner(a.prisOre)} ${per}`, 'kostnad'),
    );
    if (a.status === 'ACTIVE') {
      const knapp = lag('button', 'Si opp abonnementet', 'knapp stille');
      knapp.type = 'button';
      knapp.addEventListener('click', () => siOpp(a.id, knapp, album));
      el.append(lag('p', `Neste trekk er ${dato(a.nesteTrekk)}.`), knapp);
    } else if (a.status === 'ANGRET') {
      el.append(
        lag(
          'p',
          'Du har angret kjøpet, og tilgangen er slutt. Vi betaler det første trekket tilbake til Vipps, og det kan ta noen dager før pengene er på kontoen din.',
        ),
      );
    } else {
      const tid = a.tilOgMed >= iDag() ? 'gjelder' : 'gjaldt';
      el.append(
        lag('p', `Stoppet. ${album ? 'Albumet' : 'Reiret'} ${tid} til og med ${dato(a.tilOgMed)}.`),
      );
    }
    return el;
  }
  function tegn({ avtaler }) {
    if (!avtaler.length) return loggUt('ingen-avtale');
    liste.replaceChildren(...avtaler.map(kort));
    vis('inne');
  }

  async function siOpp(id, knapp, album) {
    const vare = album ? 'albumet' : 'Reiret';
    const sporsmal = `Vil du si opp ${vare}? Vipps trekker ikke mer. Er det mindre enn 14 dager siden du kjøpte, og det første trekket er tatt, får du pengene tilbake, og tilgangen slutter med en gang. Ellers beholder du ${vare} ut prøvetiden eller perioden du har betalt for.`;
    if (!confirm(sporsmal)) return;
    melding.hidden = true;
    knapp.disabled = true;
    knapp.textContent = 'Sier opp …';
    try {
      tegn(await kall({ handling: 'stopp', okt, id }));
      liste.focus();
    } catch (e) {
      if (e.status === 401) return loggUt('utlopt');
      melding.hidden = false;
      knapp.disabled = false;
      knapp.textContent = 'Si opp abonnementet';
    }
  }

  loggInn.addEventListener('click', async () => {
    loggInn.disabled = true;
    loggInn.setAttribute('aria-busy', 'true');
    try {
      location.assign((await kall({ handling: 'logginn', til: 'nett' })).url);
    } catch {
      ute('nett');
      ledig();
    }
  });
  addEventListener('pageshow', (e) => e.persisted && ledig());

  if (!okt) return ute(feil);
  vis('henter');
  kall({ handling: 'mitt', okt })
    .then(tegn)
    .catch((e) => (e.status === 401 ? loggUt('utlopt') : ute('nett')));
}

({ kjop, takk, abonnement })[side?.dataset.side]?.();
