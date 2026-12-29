// Linja med kjøpsknappen nederst på forsiden (29.12.2026). Den er framme bare når ingen av de andre
// kjøpsknappene er på skjermen, så det alltid er én knapp og aldri to, og den dekker ikke bunnteksten.
const linje = document.querySelector('.fast');
const framme = new Set();
const vakt = new IntersectionObserver((treff) => {
  for (const t of treff) {
    if (t.isIntersecting) framme.add(t.target);
    else framme.delete(t.target);
  }
  linje.classList.toggle('framme', !framme.size);
});
for (const el of document.querySelectorAll('.kjopsvalg .knapp, .slutt, footer')) vakt.observe(el);
