// Spec 0048 row 10: draws icon.svg, the README's banners and the home screen's icons from Mr. Coal himself.
// Run from the repository root: node .telltale/specs/0048-*/art.mjs    Needs rsvg-convert.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
const at = file => new URL(`../../../${file}`, import.meta.url)
const { COAL, COAL_EMBER, COAL_SMALL } = await import(at('src/client/brand-art.js'))
const { act, coal } = await import(at('src/coal/figure.js'))

// The tab shows it at 16 px, dsh's list of plugins larger: the picture picks its cut by its own size.
writeFileSync(at('icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><style>.i{fill:#2b2b2b}.e{fill:#c4633f}.s{display:none}@media (prefers-color-scheme:dark){.i{fill:#e8e8e8}.e{fill:#e08a6b}}@media (max-width:20px){.s{display:inline}.l{display:none}}</style><g class="l"><path class="i" d="${COAL}"/><path class="e" d="${COAL_EMBER}"/></g><path class="i s" d="${COAL_SMALL}"/></svg>\n`)

const cold = { ...act('cold', 3.2), look: [0, 0], eyes: 'open' }, warm = { ...act('work', 9), look: [0, 0], eyes: 'open' }
/** Him with his feet on (x, y), `k` times his own size. */
const him = (pose, theme, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${coal({ ...pose, theme })}</g>`

const png = (file, size, k, round) => {
  const s = 512, svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}"><rect width="${s}" height="${s}" rx="${round ? 114 : 0}" fill="#e4ded4"/>${him(cold, 'light', s / 2 - 1.5 * k, s / 2 + 48 * k, k)}</svg>`
  execFileSync('rsvg-convert', ['-w', size, '-h', size, '-o', at(`home/${file}`).pathname], { input: svg })
}
png('icon-192.png', 192, 3.5, true)
png('icon-512.png', 512, 3.5, true)
png('apple-touch-icon.png', 180, 3.4)
png('icon-maskable-512.png', 512, 2.9) // inside the circle that Android may cut out

const MOVE = '<style>@keyframes hui-heat{from{opacity:0}to{opacity:1}}.h{animation:hui-heat 4.8s ease-in-out infinite alternate}@media (prefers-reduced-motion:reduce){.h{animation:none}}</style>'
for (const [theme, field, edge, sign] of [['dark', '#2f2f2f', '#434343', '#9b9b9b'], ['light', '#ffffff', '#d6d4d0', '#6b6b6b']]) {
  const file = at(`.github/assets/banner-${theme}.svg`), was = readFileSync(file, 'utf8')
  // Kept from spec 0021's banner: the ground, the words, the frame. New: what stands at the right.
  const base = was.slice(0, was.indexOf('<style>')), defs = /<defs>.*?<\/defs><g clip-path="url\(#c\)">(?:<rect [^>]*fill="url\(#[bpe]\)"\/>){3}/s.exec(was)[0], words = was.slice(was.indexOf('<g transform="translate(88 '))
  const art = `<g class="n"><rect x="800" y="246" width="392" height="54" rx="19" fill="${field}" stroke="${edge}"/><path d="M828 266v14M821 273h14M1163 281v-15M1157 272l6-6 6 6" fill="none" stroke="${sign}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${him(cold, theme, 1062, 246, 1.95)}<g class="h">${him(warm, theme, 1062, 246, 1.95)}</g></g>`
  writeFileSync(file, base + MOVE + defs + art + words)
}
