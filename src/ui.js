// ui.js — l'interface HTML : cartes, languette des sources, frise qui se crochète, post-it, photos,
// pop-up d'accueil, onglet « À propos », bulles d'aide. La 3D est dans main.js et objects.js.
import { CHAPTERS, TIMELINE, LEXIQUE, ABOUT } from './content.js'

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e }
const attr = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&/g, '&amp;').replace(/"/g, '&quot;')
// typographie française : espace insécable avant : ; ? ! et dans les guillemets
const nb = (s) => s.replace(/« /g, '« ').replace(/ ([»:;?!])/g, ' $1')

// Lexique : souligne la première occurrence de chaque mot de LEXIQUE dans la carte (jamais à l'intérieur d'une balise)
function lex(html) {
  const used = new Set()
  return html.split(/(<[^>]+>)/).map((part) => {
    if (part.startsWith('<')) return part
    for (const { re, d } of LEXIQUE) {
      if (used.has(re)) continue
      const r = new RegExp(`(^|[^\\p{L}])(${re})(?![\\p{L}])`, 'iu')
      if (r.test(part)) {
        used.add(re)
        part = part.replace(r, (m, pre, w) => `${pre}<span class="lex" tabindex="0" data-def="${attr(d)}">${w}</span>`)
      }
    }
    return part
  }).join('')
}

const THREAD_SVG = '<svg viewBox="0 0 120 70" aria-hidden="true"><path d="M2 6 C 20 4, 26 30, 44 30 S 62 10, 76 22 S 86 54, 100 50 C 110 47, 114 40, 108 36 C 101 32, 96 42, 104 46" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>'

// ------------------------------------------------------------------ dessins de la carte (SVG)
// petit bruit doux et toujours le même pour une graine donnée
const wob = (seed) => { const p = [seed * 1.7, seed * 3.1, seed * 5.3]; return (s) => 0.55 * Math.sin(s * 0.019 + p[0]) + 0.3 * Math.sin(s * 0.047 + p[1]) + 0.15 * Math.sin(s * 0.11 + p[2]) }
// un rectangle arrondi tracé à la main : il tremble à peine (amp en pixels), comme un trait de crayon
function handRect(w, h, inset, r, seed, amp) {
  const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset, R = Math.max(2, r - inset * 0.4)
  const pieces = [
    [x1 - x0 - 2 * R, (t) => [x0 + R + t, y0, 0, -1]],
    [(Math.PI * R) / 2, (t) => { const a = -Math.PI / 2 + t / R; return [x1 - R + Math.cos(a) * R, y0 + R + Math.sin(a) * R, Math.cos(a), Math.sin(a)] }],
    [y1 - y0 - 2 * R, (t) => [x1, y0 + R + t, 1, 0]],
    [(Math.PI * R) / 2, (t) => { const a = t / R; return [x1 - R + Math.cos(a) * R, y1 - R + Math.sin(a) * R, Math.cos(a), Math.sin(a)] }],
    [x1 - x0 - 2 * R, (t) => [x1 - R - t, y1, 0, 1]],
    [(Math.PI * R) / 2, (t) => { const a = Math.PI / 2 + t / R; return [x0 + R + Math.cos(a) * R, y1 - R + Math.sin(a) * R, Math.cos(a), Math.sin(a)] }],
    [y1 - y0 - 2 * R, (t) => [x0, y1 - R - t, -1, 0]],
    [(Math.PI * R) / 2, (t) => { const a = Math.PI + t / R; return [x0 + R + Math.cos(a) * R, y0 + R + Math.sin(a) * R, Math.cos(a), Math.sin(a)] }],
  ]
  const total = pieces.reduce((a, [l]) => a + l, 0), n = Math.max(32, Math.round(total / 10)), f = wob(seed), pts = []
  for (let i = 0; i < n; i++) {
    let s = (i / n) * total, k = 0
    while (k < pieces.length - 1 && s > pieces[k][0]) { s -= pieces[k][0]; k++ }
    const [x, y, nx, ny] = pieces[k][1](s), d = f((i / n) * total) * amp
    pts.push([x + nx * d, y + ny * d])
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m0 = mid(pts[n - 1], pts[0])
  let d = `M${m0[0].toFixed(1)} ${m0[1].toFixed(1)}`
  for (let i = 0; i < n; i++) { const m = mid(pts[i], pts[(i + 1) % n]); d += `Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}` }
  return d + 'Z'
}
// un brin de fil : un trait épais au contour d'encre, avec les petites torsades du fil (comme dans tes dessins)
function yarnStrand(p0, p1, p2, w = 5.6) {
  const q = (t) => { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]] }
  const d = `M${p0} Q${p1} ${p2}`
  let twists = ''
  for (let t = 0.08; t < 0.95; t += 0.11) {
    const a = q(t), b = q(t + 0.01), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, h = w / 2, sl = w * 0.32
    twists += `M${(a[0] + ty * h - tx * sl).toFixed(2)} ${(a[1] - tx * h - ty * sl).toFixed(2)}L${(a[0] - ty * h + tx * sl).toFixed(2)} ${(a[1] + tx * h + ty * sl).toFixed(2)}`
  }
  return `<path class="y-out" d="${d}" stroke-width="${w + 2.2}"/><path class="y-in" d="${d}" stroke-width="${w}"/><path class="y-tw" d="${twists}"/>`
}
// la croix de fermeture : deux brins de fil croisés
const YARN_X = `<svg viewBox="0 0 32 32" aria-hidden="true">${yarnStrand([7, 8], [15, 15.5], [25, 25])}${yarnStrand([25.5, 7], [17, 14], [7, 25])}</svg>`
// un bouton à coudre (4 trous) ; une fois la carte passée, le fil passe dans les trous en croix
const HOLES = [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]
const BUTTON = `<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle class="b-body" r="8.6"/><circle class="b-rim" r="6.4"/>${HOLES.map(([x, y]) => `<circle class="b-hole" cx="${x}" cy="${y}" r="1.55"/>`).join('')}<path class="b-sew" pathLength="1" d="M-3.4 -3.4 L3.4 3.4"/><path class="b-sew b2" pathLength="1" d="M3.4 -3.4 L-3.4 3.4"/></svg>`

export class UI {
  constructor(h) {
    this.h = h // { onStart, onSkip, onClose }
    this.done = new Set() // cartes lues "ch-k"
    this.sewn = new Set() // cartes passées : leur bouton est cousu

    // --- pop-up d'accueil
    // pas de bouton « Commencer » : un bouton à coudre, comme ceux des cartes ; on clique, le fil le coud en croix, et c'est parti
    this.pop = el('div', 'pop', `<p>Venez découvrir le crochet</p><button class="start" aria-label="Commencer">${BUTTON}</button>`)
    const startBtn = this.pop.querySelector('.start')
    startBtn.addEventListener('click', () => {
      if (startBtn.classList.contains('sewn')) return
      startBtn.classList.add('sewn')
      setTimeout(() => { this.pop.classList.remove('show'); h.onStart() }, RM ? 100 : 950)
    })
    this.skip = el('button', 'skip', 'Passer l’intro')
    this.skip.addEventListener('click', () => h.onSkip())

    // --- onglet « À propos » (discret, en haut à droite)
    this.aboutBtn = el('button', 'about-btn', 'À propos')
    this.about = el('div', 'about', `<div class="about-box" role="dialog" aria-modal="true" aria-label="${ABOUT.title}"><button class="x" aria-label="Fermer">×</button><h2>${ABOUT.title}</h2>${nb(ABOUT.html)}</div>`)
    this.about.hidden = true
    this.aboutBtn.addEventListener('click', () => this.showAbout(true))
    this.about.addEventListener('click', (e) => { if (e.target === this.about || e.target.closest('.x')) this.showAbout(false) })

    // --- la carte : un texte, parfois une stat, un constat, des points pour se repérer. Rien d'autre.
    this.card = el('section', 'card')
    this.card.setAttribute('aria-live', 'polite')
    this.card.innerHTML = `
      <div class="paper">
        <svg class="edge" aria-hidden="true"><path class="e-fill"/><path class="e-line"/><path class="e-seam"/></svg>
        <button class="x close" aria-label="Fermer et revenir aux objets">${YARN_X}</button>
        <p class="txt"></p><p class="stat"></p><p class="note"></p>
        <div class="row"><button class="nav prev" aria-label="Carte précédente">←</button><span class="dots" aria-hidden="true"></span><span class="sr count"></span><button class="nav next">Suivant</button></div>
      </div>
      <button class="thread" aria-expanded="false" aria-label="Voir les sources de cette carte">${THREAD_SVG}</button>
      <div class="srcs" hidden><ul></ul></div>`
    this.$ = (s) => this.card.querySelector(s)
    this.$('.thread').addEventListener('click', () => this.toggleSources())
    this.$('.close').addEventListener('click', () => this._cancel?.())
    new ResizeObserver(() => this.drawEdge()).observe(this.$('.paper'))

    // --- à côté de la carte : photos scotchées et post-it (les dates de la carte)
    this.side = el('aside', 'side')
    this.media = el('div', 'media')
    this.postit = el('div', 'postit')
    this.side.append(this.media, this.postit)

    // --- la frise : toutes les dates en gris ; les mailles qui y mènent se crochètent quand on lit leur carte
    this.frise = el('nav', 'frise')
    this.frise.setAttribute('aria-label', 'Frise chronologique')
    this.buildFrise()

    // --- bulles
    this.hint = el('p', 'hint')
    this.tipEl = el('div', 'tip')
    this.toastEl = el('div', 'toast'); this.toastEl.setAttribute('role', 'status')

    // --- accès au clavier : un bouton par objet (invisibles tant qu'on n'y navigue pas au clavier)
    this.keys = el('nav', 'keys')
    this.keys.setAttribute('aria-label', 'Les objets')
    this.keys.innerHTML = CHAPTERS.map((c, i) => `<button data-i="${i}">${c.label} · ${c.sub}</button>`).join('')
    this.keys.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) h.onPick(+b.dataset.i) })

    addEventListener('resize', () => { this.refitFrise(); this.fitCard() })
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (!this.about.hidden) this.showAbout(false); else this._cancel?.() }
      if (!this._play) return
      if (e.key === 'ArrowRight') this.$('.next').click()
      if (e.key === 'ArrowLeft') this.$('.prev').click()
    })
    document.body.append(this.card, this.side, this.hint, this.tipEl, this.toastEl, this.pop, this.skip, this.aboutBtn, this.about, this.keys)
  }

  // ------------------------------------------------------------------ frise
  // La frise est une chaînette dessinée au trait, à sa vraie taille (pour que les boucles restent rondes).
  // Chaque date est un petit nœud ; entre deux dates, des mailles en l'air. Au départ tout est en gris clair,
  // « à crocheter » ; quand on lit la carte d'une date, les mailles qui y mènent se tracent à l'encre puis se colorent.
  buildFrise() {
    const n = TIMELINE.length, W = Math.round(Math.min(1100, innerWidth * 0.94)), H = 58, pad = 16, y = 28
    const hz = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x) } // petit tremblé, toujours le même
    const xs = TIMELINE.map((_, i) => pad + ((W - 2 * pad) * i) / (n - 1))
    const kr = Math.min(6.2, (xs[1] - xs[0]) * 0.3) // taille des nœuds : plus petits si la place manque (mobile)
    const loop = (cls, cx, rx, ry, rot, d) => `<ellipse class="${cls}" pathLength="1" cx="${cx.toFixed(1)}" cy="${y}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" transform="rotate(${rot.toFixed(1)} ${cx.toFixed(1)} ${y})"${d != null ? ` style="--d:${d}ms"` : ''}/>`
    let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">`
    TIMELINE.forEach((m, i) => {
      if (!i) return
      const a = xs[i - 1] + kr + 1.5, b = xs[i] - kr - 1.5, k = Math.max(1, Math.round((b - a) / 8)), step = (b - a) / k
      svg += `<g class="seg" data-i="${i}" style="--c:${CHAPTERS[m.card[0]].color}">`
      for (let j = 0; j < k; j++) {
        const s = i * 31 + j, cx = a + step * (j + 0.5) + (hz(s, 1) - 0.5) * 1.2
        const rx = step * (0.58 + (hz(s, 2) - 0.5) * 0.1), ry = 3.3 + (hz(s, 3) - 0.5) * 0.8, rot = (hz(s, 4) - 0.5) * 14
        svg += loop('ghost', cx, rx, ry, rot) + loop('st', cx, rx, ry, rot, j * 55)
      }
      svg += '</g>'
    })
    // les nœuds (les dates) : une boucle plus grosse, avec un petit trait au milieu
    svg += TIMELINE.map((m, i) => `<g class="dot" data-i="${i}" style="--c:${CHAPTERS[m.card[0]].color}"><circle class="ring" cx="${xs[i]}" cy="${y}" r="${(kr + 3.8).toFixed(1)}"/><circle cx="${xs[i]}" cy="${y}" r="${kr.toFixed(1)}"/><path d="M${(xs[i] - kr * 0.45).toFixed(1)} ${y + 0.6} L${(xs[i] + kr * 0.45).toFixed(1)} ${y - 0.6}"/></g>`).join('')
    svg += '</svg>'
    this.frise.style.width = `${W}px`
    this.frise.innerHTML = `<div class="frise-in">${svg}<ol>${TIMELINE.map((m, i) => `<li data-i="${i}" class="${i % 2 ? 'up' : 'down'}" style="left:${xs[i].toFixed(1)}px"><span>${m.y}</span></li>`).join('')}</ol></div>`
    this.frise.querySelectorAll('li').forEach((li) => { const m = TIMELINE[+li.dataset.i]; li.title = `${m.y} · ${m.t}` })
  }
  // redessine la frise à la bonne taille (sans rejouer les animations)
  refitFrise() {
    if (Math.round(Math.min(1100, innerWidth * 0.94)) === parseInt(this.frise.style.width)) return
    this.frise.classList.add('instant')
    this.buildFrise()
    this.updateFrise(this._now?.[0] ?? -1, this._now?.[1] ?? -1)
    requestAnimationFrame(() => requestAnimationFrame(() => this.frise.classList.remove('instant')))
  }
  // les dates de la carte lue se crochètent (une seule fois) ; celles de la carte affichée sont mises en avant
  updateFrise(chi, k) {
    const key = `${chi}-${k}`
    this._now = [chi, k]
    TIMELINE.forEach((m, i) => {
      const read = this.done.has(`${m.card[0]}-${m.card[1]}`), now = m.card[0] === chi && m.card[1] === k
      this.frise.querySelector(`.dot[data-i="${i}"]`).classList.toggle('done', read)
      this.frise.querySelector(`.dot[data-i="${i}"]`).classList.toggle('now', now)
      this.frise.querySelector(`li[data-i="${i}"]`).classList.toggle('now', now)
      this.frise.querySelector(`li[data-i="${i}"]`).classList.toggle('done', read)
      const seg = this.frise.querySelector(`.seg[data-i="${i}"]`)
      if (seg) seg.classList.toggle('done', read)
    })
    return key
  }

  // ------------------------------------------------------------------ bulles, pop-up
  showFrise(on) { this.frise.classList.toggle('show', on) }
  showPop(on) { this.pop.classList.toggle('show', on) }
  showSkip(on) { this.skip.classList.toggle('show', on) }
  showAbout(open) { this.about.hidden = !open; if (open) this.about.querySelector('.x').focus() }
  setHint(text) { this.hint.textContent = text || ''; this.hint.classList.toggle('show', !!text) }
  tip(text, x, y) {
    if (!text) { this.tipEl.classList.remove('show'); return }
    this.tipEl.textContent = text
    this.tipEl.style.transform = `translate(${Math.round(x + 16)}px, ${Math.round(y + 14)}px)`
    this.tipEl.classList.add('show')
  }
  toast(msg, ms = 5000) {
    this.toastEl.textContent = msg; this.toastEl.classList.add('show')
    clearTimeout(this._tt); this._tt = setTimeout(() => this.toastEl.classList.remove('show'), ms)
  }
  // les photos passent du noir et blanc à la couleur avec l'objet (0 = gris, 1 = couleur)
  setTint(v) { this.side.style.setProperty('--sat', v.toFixed(3)) }

  // ------------------------------------------------------------------ sources (le bout de fil)
  toggleSources(force) {
    const box = this.$('.srcs'), open = force ?? box.hidden
    box.hidden = !open
    this.$('.thread').setAttribute('aria-expanded', String(open))
    this.card.classList.toggle('src-open', open)
  }

  // ------------------------------------------------------------------ cartes
  hideCard() { this.card.classList.remove('show'); this.side.classList.remove('show'); this.toggleSources(false) }
  cancel() { this._cancel?.() }

  // le bord de la carte, tracé à la main, et sa couture en pointillés (un peu différents à chaque carte)
  drawEdge() {
    const paper = this.$('.paper'), w = paper.offsetWidth, h = paper.offsetHeight
    if (!w || !h) return
    const svg = this.$('.edge'), seed = this._seed ?? 1
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
    const outer = handRect(w, h, 1.5, 14, seed, 1.1)
    svg.querySelector('.e-fill').setAttribute('d', outer)
    svg.querySelector('.e-line').setAttribute('d', outer)
    svg.querySelector('.e-seam').setAttribute('d', handRect(w, h, 9, 14, seed + 7, 0.8))
  }

  // Pas de barre de défilement : si la carte ne tient pas sous la frise, on réduit un peu le texte (--k)
  fitCard() {
    if (!this.card.classList.contains('show') && !this._fitting) return
    const paper = this.$('.paper'), st = this.card.style
    const top = this.frise.classList.contains('show') ? this.frise.getBoundingClientRect().bottom + 14 : 14
    const mobile = innerWidth < 900
    const sideH = mobile && this.side.offsetHeight ? this.side.offsetHeight + 10 : 0
    const room = innerHeight - parseFloat(getComputedStyle(this.card).bottom) - top - sideH
    let k = 1; st.setProperty('--k', k)
    while (paper.offsetHeight > room && k > 0.72) { k = +(k - 0.03).toFixed(2); st.setProperty('--k', k) }
    if (mobile) this.side.style.bottom = `calc(${parseFloat(getComputedStyle(this.card).bottom) + paper.offsetHeight + 10}px)`
    else this.side.style.bottom = ''
  }

  // Joue les cartes d'un chapitre. onShow(k) à chaque carte. Résout 'done' (dernière carte validée) ou 'cancel'.
  playCards(chi, onShow, start = 0) {
    const ch = CHAPTERS[chi], cards = ch.cards
    return new Promise((res) => {
      let k = start
      const next = this.$('.next'), prev = this.$('.prev')
      const finish = (v) => { this._cancel = null; this._play = null; next.onclick = prev.onclick = null; this.hideCard(); res(v) }
      this._cancel = () => finish('cancel')
      const show = () => {
        const c = cards[k], last = k === cards.length - 1
        this.hideCard()
        requestAnimationFrame(() => {
          this.card.style.setProperty('--acc', ch.color)
          this.side.style.setProperty('--acc', ch.color)
          this.$('.txt').innerHTML = lex(nb(c.text))
          this.$('.stat').innerHTML = c.stat ? nb(c.stat) : ''
          this.$('.stat').hidden = !c.stat
          this.$('.note').innerHTML = nb(c.note)
          this.$('.srcs ul').innerHTML = c.src.map((s) => `<li>${s.u ? `<a href="${attr(s.u)}" target="_blank" rel="noopener noreferrer">${s.t}</a>` : s.t}</li>`).join('')
          // les boutons : la carte affichée est mise en avant ; les cartes passées sont cousues (le fil passe dans les trous)
          this.$('.dots').innerHTML = cards.map((_, i) => {
            const id = `${chi}-${i}`, sewn = i !== k && this.done.has(id), fresh = sewn && !this.sewn.has(id)
            if (sewn) this.sewn.add(id)
            return `<i class="${i === k ? 'on' : ''}${sewn ? ' sewn' : ''}${fresh ? ' fresh' : ''}">${BUTTON}</i>`
          }).join('')
          this._seed = chi * 11 + k + 1
          this.$('.count').textContent = `${ch.label}, carte ${k + 1} sur ${cards.length}`
          next.textContent = last ? 'Terminer' : 'Suivant'
          prev.style.visibility = k === 0 ? 'hidden' : 'visible'
          this.done.add(`${chi}-${k}`)
          this.updateFrise(chi, k)
          // photos scotchées, un peu de travers
          const imgs = [].concat(c.img || [])
          this.media.replaceChildren(...imgs.map((im, n) => {
            const fig = el('figure', 'shot'), a = el('a'), img = el('img')
            a.target = '_blank'; a.rel = 'noopener noreferrer'; if (im.href) a.href = im.href
            img.src = im.src; img.alt = im.alt || ''; a.append(img)
            const cap = el('figcaption'); cap.textContent = im.credit || ''
            fig.append(a, cap)
            fig.style.setProperty('--tilt', `${((k + n) % 2 ? 1 : -1) * (1.6 + ((k + n) % 3) * 0.7)}deg`)
            return fig
          }))
          this.media.dataset.n = imgs.length
          // post-it : les dates racontées dans cette carte
          // (au téléphone, les dates arrivent en notifications sur l'écran : pas de post-it)
          const dates = ch.id === 'phone' ? [] : TIMELINE.filter((m) => m.card[0] === chi && m.card[1] === k)
          this.postit.innerHTML = dates.map((m) => `<p><b>${m.y}</b>${m.t}</p>`).join('')
          this.postit.hidden = !dates.length
          this.side.classList.toggle('empty', !imgs.length && !dates.length)
          this._fitting = true; this.fitCard(); this._fitting = false
          this.card.classList.add('show'); this.side.classList.add('show')
          this.fitCard(); this.drawEdge()
          next.focus({ preventScroll: true })
          onShow?.(k)
        })
      }
      this._play = { chi }
      next.onclick = () => { if (k < cards.length - 1) { k++; show() } else finish('done') }
      prev.onclick = () => { if (k > 0) { k--; show() } }
      show()
    })
  }
}
export { RM }