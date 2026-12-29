// Spec 0048 row 10: draws icon.svg, the README's banners and the home screen's icons from Mr. Coal himself.
// Run from the repository root: node .telltale/specs/0048-*/art.mjs    Needs rsvg-convert.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
const at = file => new URL(`../../../${file}`, import.meta.url)
const { COAL, COAL_SMALL } = await import(at('plugins/ui/client/brand-art.js'))
const { act, coal } = await import(at('plugins/ui/coal/figure.js'))

// The tab shows it at 16 px, dsh's list of plugins larger: the picture picks its cut by its own size.
writeFileSync(at('icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><style>.i{fill:#2b2b2b}.s{display:none}@media (prefers-color-scheme:dark){.i{fill:#e8e8e8}}@media (max-width:20px){.s{display:inline}.l{display:none}}</style><g class="l"><path class="i" d="${COAL}"/></g><path class="i s" d="${COAL_SMALL}"/></svg>\n`)

const cold = { ...act('cold', 3.2), look: [0, 0], eyes: 'open' }
/** Him with his feet on (x, y), `k` times his own size. */
const him = (pose, theme, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${coal({ ...pose, theme })}</g>`

// The home screen's icons: the logo in one colour, on white, and for a phone in the dark on the dark page's colour. `k` is
// how many of 512 units one of the logo's 24 takes.
const png = (file, size, k, round, ground = '#ffffff', ink = '#1f1f1f') => {
  const s = 512, svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}"><rect width="${s}" height="${s}" rx="${round ? 114 : 0}" fill="${ground}"/><path transform="translate(${s / 2 - 12 * k} ${s / 2 - 12 * k}) scale(${k})" fill="${ink}" d="${COAL}"/></svg>`
  execFileSync('rsvg-convert', ['-w', size, '-h', size, '-o', at(`plugins/ui/home/${file}`).pathname], { input: svg })
}
png('icon-192.png', 192, 13.5, true)
png('icon-512.png', 512, 13.5, true)
png('apple-touch-icon.png', 180, 13)
png('apple-touch-icon-dark.png', 180, 13, false, '#191919', '#efefef')
png('icon-maskable-512.png', 512, 11) // inside the circle that Android may cut out

// The banner: he stands on the input field, heating and cooling, while smoke rolls behind him and round the field's ends.
const f = v => +v.toFixed(1), rnd = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
const near = (x, c, w, h) => h * Math.exp(-(((x - c) / w) ** 2))
const glow = (id, x, y, r, o, tone) => `<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}" gradientUnits="userSpaceOnUse"><stop stop-color="${tone}" stop-opacity="${o}"/><stop offset=".45" stop-color="${tone}" stop-opacity="${o * .35}"/><stop offset="1" stop-color="${tone}" stop-opacity="0"/></radialGradient>`
/**
 * Each puff swells out of the bank, drifts to the left and up, spreads and thins out. Its three tones share one way, so it
 * stays one round thing. Where `lift` is below 0 only the tops of low puffs show; `calm(x)` says how much of the rise is left.
 */
const roll = ([lit, body, under], name, { n, from, to, y, lift, r, life, go, seed, calm = () => 1 }) => {
  const puffs = Array.from({ length: n }, (_, i) => {
    const x = from + (to - from) * (i + .9 * rnd(seed + i)) / n, deep = lift(x) < 0 ? 0 : rnd(seed + i * 2.7), T = life * (.75 + .5 * rnd(seed + i * 4.1))
    return { x, y: y - lift(x) * (1 - deep * deep), r: r * (.82 + .6 * rnd(seed + i * 3.3) ** 1.5) * (1 + .35 * deep), T, at: -T * ((i * .618 + .3 * rnd(seed + i * 6.1)) % 1), dx: -go * (.7 + .7 * rnd(seed + i * 5.3)), dy: -go * (.12 + .4 * rnd(seed + i * 8.9)) * (1 - deep * .7) * calm(x) }
  })
  const css = `@keyframes ${name}{0%{opacity:0;transform:scale(.45)}18%{opacity:1}35%{transform:translate(calc(var(--x)*.33),calc(var(--y)*.25)) scale(.95)}62%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1.3)}}.${name}{animation:${name} linear infinite}`
    + puffs.map((p, i) => `.${name}${i}{--x:${f(p.dx)}px;--y:${f(p.dy)}px;transform-origin:${f(p.x)}px ${f(p.y)}px;animation-duration:${f(p.T)}s;animation-delay:${f(p.at)}s}`).join('')
  const layer = (tone, big, dx, dy, o = 1) => `<g fill="${tone}"${o < 1 ? ` opacity="${o}"` : ''}>${puffs.map((p, i) => `<circle class="${name} ${name}${i}" cx="${f(p.x + dx * p.r)}" cy="${f(p.y + dy * p.r)}" r="${f(p.r * big)}"/>`).join('')}</g>`
  return { css, art: layer(under, 1.04, 0, 0) + layer(body, .9, -.05, -.12) + layer(lit, .64, -.13, -.3, .7) }
}
const LOOK = {
  dark: { shade: [.62, .4], pool: .5, smoke: ['#d3c7b9', '#a3978c', '#756a62'], field: '#36302d', edge: '#7a6255', back: .3, front: .72, air: .6, fire: .8, blend: 'overlay', mask: ' mask="url(#M)"' },
  light: { shade: [.34, .2], pool: .34, smoke: ['#fdfaf6', '#e6dfd7', '#cfc6bc'], field: '#fffdfb', edge: '#d8c8bc', back: .6, front: .85, air: .42, fire: .6, blend: 'multiply', mask: '' },
}
const k = 2.42, X = 1020, Y = 262, END = 1240, FOOT = Y + 5 * k // the field's edge runs under the middle of his base
const stands = (t, vein) => ({ ...act('work', t), vein, mood: {}, lid: 1, eyes: 'open', bits: [], lit: 0, large: true, look: [-1.3, .1] })
/**
 * What lies on the field under him, at this size finer than his own: a shadow where his front and his side stand on it, dark at
 * his foot and soft all round, and, `warm`, the light of his heat.
 */
const under = (c, warm) => `<g clip-path="url(#U)"><g transform="translate(${X} ${FOOT}) scale(${k})">${warm ? `<ellipse cx="-8" cy="1" rx="78" ry="21" fill="url(#W)"/>` : `<g fill="#140b08"><ellipse cx="0" cy="0" rx="49" ry="6.5" opacity="${c.shade[1]}" filter="url(#B)"/><ellipse cx="1" cy="0" rx="42.5" ry="2.1" opacity="${c.shade[0]}" filter="url(#A)"/></g>`}</g></g>`
for (const [theme, c] of Object.entries(LOOK)) {
  const file = at(`.github/assets/banner-${theme}.svg`), was = readFileSync(file, 'utf8')
  // Kept from the banner before: the ground (its gradient and its dots), the name and the frame.
  const [, defs, ground] = /<defs>(.*?)(?:<radialGradient id="G".*?)?<\/defs><g clip-path="url\(#c\)">((?:<rect [^>]*fill="url\(#[bp]\)"\/>){2})/s.exec(was)
  const [, name] = /<g transform="translate\(88 [\d.]+\) scale\([\d.]+\)">(.*?<\/g><\/g>)<\/g>/s.exec(was), frame = was.slice(was.lastIndexOf('</g><rect x=".5"'))
  const back = roll(c.smoke, 't', { n: 34, from: 730, to: 1370, y: 318, lift: x => 60 + near(x, 1240, 110, 96) + near(x, 800, 90, 40), r: 48, life: 9, go: 70, seed: 3 })
  // It stays low under the name and before his feet.
  const front = roll(c.smoke, 's', { n: 72, from: -10, to: 1370, y: 334, lift: x => x > 800 && x < 1225 ? -34 : 14 + near(x, 1275, 50, 56) + near(x, 715, 70, 46), r: 37, life: 6.5, go: 80, seed: 21, calm: x => x < 680 || (x > 830 && x < 1200) ? .35 : 1 })
  const css = `@keyframes heat{from{opacity:0}to{opacity:1}}.h{animation:heat 3.6s ease-in-out infinite alternate}${back.css}${front.css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}`
  const more = glow('G', 1010, 230, 560, c.air, '#ff7a3c') + glow('F', 1000, 250, 330, c.fire, '#ff7d33')
    + (c.mask && '<linearGradient id="MG"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity=".4"/><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".85"/></linearGradient><mask id="M"><rect width="1280" height="320" fill="url(#MG)"/></mask>')
    + `<clipPath id="U"><path d="M742 ${Y + .8}H${END}V320H742Z"/></clipPath><radialGradient id="W"><stop stop-color="#ff7a3c" stop-opacity="${c.pool}"/><stop offset=".5" stop-color="#ff7a3c" stop-opacity="${c.pool * .3}"/><stop offset="1" stop-color="#ff7a3c" stop-opacity="0"/></radialGradient>`
    + ['A', 1.3, 'B', 4].reduce((all, one, i, list) => i % 2 ? all : `${all}<filter id="${one}" x="-40%" y="-300%" width="180%" height="700%"><feGaussianBlur stdDeviation="${list[i + 1] * 1.6} ${list[i + 1]}"/></filter>`, '')
    + `<linearGradient id="H" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${c.smoke[1]}" stop-opacity="0"/><stop offset=".7" stop-color="${c.smoke[1]}" stop-opacity=".8"/></linearGradient>`
  const art = `<rect width="1280" height="320" fill="url(#G)"/><g opacity="${c.back}">${back.art}</g><rect x="742" y="${Y}" width="${END - 742}" height="110" rx="30" fill="${c.field}" stroke="${c.edge}" stroke-width="1.5"/><g class="h">${under(c, true)}</g>${under(c)}${him(stands(3, [.6, .8]), theme, X, FOOT, k)}<g class="h">${him(stands(5.3, [1.08, 1]), theme, X, FOOT, k)}</g><g opacity="${c.front}"${c.mask}><rect y="${Y}" width="742" height="58" fill="url(#H)"/>${front.art}</g><rect class="h" width="1280" height="320" fill="url(#F)" style="mix-blend-mode:${c.blend}"/>`
  writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 320" width="1280" height="320"><title>Hookah Harness</title><style>${css}</style><defs>${defs}${more}</defs><g clip-path="url(#c)">${ground}<g>${art}</g><g transform="translate(88 96) scale(4.5)">${name}</g>${frame}`)
}
