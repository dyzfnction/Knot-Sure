// phone-apps.js — l'écran du téléphone, en HTML collé sur l'écran 3D (main.js le recolle à chaque image).
// On passe d'appli en appli au fil des cartes : l'accueil, un mur d'épingles, une appli de tutos vidéo,
// une appli de vidéos courtes. Ce sont des imitations : pas de vrais logos ni de vrais noms.
import { PASTEL, GRANNY_PALETTES, granny, seeded, stitches } from './draw.js'
import { TUTO } from './content.js'
import imgGranny from './assets/img/refs/granny-square.jpg'
import imgAfghan from './assets/img/refs/afghan-1981.jpg'
import imgIrish from './assets/img/refs/irish-crochet.jpg'
import imgCrochets from './assets/img/refs/crochets.jpg'
import imgNalbinding from './assets/img/refs/nalbinding.jpg'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// une vignette dessinée : un granny square aux couleurs pastel
function grannyThumb(i, size = 160) {
  const c = document.createElement('canvas'); c.width = c.height = size
  const g = c.getContext('2d'), pal = GRANNY_PALETTES[i % GRANNY_PALETTES.length]
  g.fillStyle = pal[0]; g.fillRect(0, 0, size, size); granny(g, 0, 0, size, pal, seeded(i + 3)); stitches(g, size, size, { cols: 10, rows: 10, a: 0.2, dark: 0.1 })
  return c.toDataURL()
}

const ICONS = [
  { k: 'pins', n: 'Épingles', c: PASTEL.corail, s: '<path d="M12 3a5 5 0 0 0-2 9.6V21l2-2 2 2v-8.4A5 5 0 0 0 12 3z" fill="#fff"/>' },
  { k: 'video', n: 'Tuto+', c: '#e35d5d', s: '<path d="M9 7v10l8-5z" fill="#fff"/>' },
  { k: 'shorts', n: 'Courts', c: '#2c2c33', s: '<path d="M8 6h5a4 4 0 0 1 0 8h-1v4H8z" fill="#fff"/>' },
  { k: 'forum', n: 'fil & co', c: PASTEL.lavande, s: '<circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width="2"/><path d="M7 10c3 2 7 2 10 0M7 14c3 2 7 2 10 0" stroke="#fff" stroke-width="1.6" fill="none"/>' },
  { k: 'patterns', n: 'Patrons', c: PASTEL.sauge, s: '<path d="M7 4h8l3 3v13H7z" fill="#fff"/><path d="M9 11h7M9 14h7M9 17h4" stroke="#7d9a77" stroke-width="1.5"/>' },
  { k: 'shop', n: 'Boutique', c: PASTEL.miel, s: '<path d="M6 9h12l-1 11H7zM9 9a3 3 0 0 1 6 0" fill="none" stroke="#fff" stroke-width="2"/>' },
  { k: 'photo', n: 'Photos', c: PASTEL.ciel, s: '<rect x="5" y="6" width="14" height="12" rx="2" fill="#fff"/><circle cx="10" cy="11" r="2" fill="#9fb0e0"/>' },
  { k: 'msg', n: 'Messages', c: '#7fc98f', s: '<path d="M5 6h14v9H10l-4 3v-3H5z" fill="#fff"/>' },
]

export function createPhoneApps() {
  const el = document.createElement('div')
  el.className = 'ov ov-phone'
  el.dataset.w = 360; el.dataset.h = 754 // proportions de l'écran du téléphone 3D
  const thumbs = [0, 1, 2, 3, 4].map((i) => grannyThumb(i))
  const pin = (src, cap, h) => `<figure class="pin" style="--h:${h}px"><img src="${src}" alt=""><figcaption>${esc(cap)}</figcaption></figure>`
  el.innerHTML = `
    <div class="ph">
      <div class="ph-top"><b>9:41</b><i class="ph-island"></i><span class="ph-bat"></span></div>
      <div class="notifs" aria-live="polite"></div>
      <section class="app" data-app="home">
        <div class="home-grid">${ICONS.map((a) => `<div class="ic" data-k="${a.k}"><span style="background:${a.c}"><svg viewBox="0 0 24 24">${a.s}</svg></span><small>${a.n}</small>${['forum', 'pins', 'video'].includes(a.k) ? '<em>' + (a.k === 'forum' ? 12 : a.k === 'pins' ? 5 : 3) + '</em>' : ''}</div>`).join('')}</div>
        <div class="home-widget"><b>fil & co</b><span>Ta communauté de crochet en ligne</span><span class="w-n">près de 9 millions d’inscrits</span></div>
      </section>
      <section class="app" data-app="pins">
        <header class="app-h"><b>Épingles</b><span>pour toi</span></header>
        <div class="feed"><div class="pins"><div class="col">${pin(thumbs[0], 'Granny square pastel', 120)}${pin(imgAfghan, 'Plaid de granny squares', 190)}${pin(thumbs[3], 'Motif soleil', 110)}${pin(imgCrochets, 'Mes crochets', 130)}</div>
        <div class="col">${pin(imgGranny, 'Le granny classique', 150)}${pin(thumbs[1], 'Patron gratuit', 120)}${pin(imgIrish, 'Dentelle d’Irlande', 160)}${pin(thumbs[2], 'Plaid en carrés', 120)}</div></div>
        <div class="pins"><div class="col">${pin(thumbs[4], 'Sac en granny squares', 150)}${pin(imgNalbinding, 'Chaussons d’autrefois', 130)}${pin(thumbs[1], 'Bordure coquille', 110)}</div>
        <div class="col">${pin(thumbs[3], 'Coussin soleil', 120)}${pin(imgAfghan, 'Le plaid de mamie', 170)}${pin(thumbs[0], 'Bonnet pompon', 120)}</div></div></div>
      </section>
      <section class="app" data-app="tags">
        <header class="app-h"><b>Épingles</b><span>tendances</span></header>
        <div class="chips"><i>#cottagecore</i><i>#craftcore</i><i>#whimsy</i><i>#whimsigoth</i><i>#grandmaera</i></div>
        <div class="feed"><div class="pins"><div class="col">${pin(thumbs[4], '#cottagecore', 150)}${pin(imgNalbinding, '#grandmaera', 140)}${pin(thumbs[2], '#whimsy', 120)}</div>
        <div class="col">${pin(thumbs[1], '#craftcore', 120)}${pin(thumbs[0], '#whimsigoth', 160)}${pin(imgGranny, '#cottagecore', 130)}</div></div>
        <div class="pins"><div class="col">${pin(thumbs[2], '#craftcore', 130)}${pin(imgAfghan, '#grandmaera', 170)}</div>
        <div class="col">${pin(thumbs[3], '#whimsy', 150)}${pin(imgCrochets, '#craftcore', 140)}${pin(thumbs[1], '#cottagecore', 110)}</div></div></div>
      </section>
      <section class="app" data-app="video">
        <header class="app-h dark"><b>Tuto+</b><span>⌕</span></header>
        <div class="player"></div>
        <div class="vid-meta"><b>${esc(TUTO.title)}</b><span>${esc(TUTO.author)} · vidéo intégrée depuis YouTube</span></div>
        <div class="vid-list">${['Le cercle magique en 2 minutes', 'Ton premier granny square', 'Lire une grille de crochet'].map((t, i) => `<div class="vl"><img src="${thumbs[i + 1]}" alt=""><span>${esc(t)}</span></div>`).join('')}</div>
      </section>
      <section class="app" data-app="shorts">
        <canvas class="short-c" width="360" height="700"></canvas>
        <div class="short-side"><span>♥<small>48,2 k</small></span><span>💬<small>1 204</small></span><span>↗<small>partager</small></span></div>
        <div class="short-cap"><b>@fil.et.patchwork</b><span>Le cardigan patchwork, refait au crochet ✿ carré par carré</span></div>
      </section>
      <div class="ph-bar"></div>
    </div>`
  const apps = [...el.querySelectorAll('.app')]
  const notifs = el.querySelector('.notifs')
  let timers = []
  // les fils d'épingles défilent tout seuls (comme quand on fait défiler du pouce) ; on peut aussi les faire défiler soi-même
  let feedRaf = 0, touched = 0
  el.querySelectorAll('.feed').forEach((f) => ['wheel', 'pointerdown', 'touchstart'].forEach((ev) => f.addEventListener(ev, () => { touched = performance.now() }, { passive: true })))
  const scrollFeed = () => {
    const f = el.querySelector('.app.on .feed')
    if (f && performance.now() - touched > 2500) { f.scrollTop += 0.6; if (f.scrollTop + f.clientHeight >= f.scrollHeight - 1) f.scrollTop = 0 }
    feedRaf = requestAnimationFrame(scrollFeed)
  }
  const player = el.querySelector('.player')
  const sc = el.querySelector('.short-c'), sg = sc.getContext('2d')
  let current = null, raf = 0, t0 = 0

  // la vidéo courte : un cardigan patchwork qui se construit carré par carré
  const drawShort = (t) => {
    const w = sc.width, h = sc.height
    sg.fillStyle = '#efe6dc'; sg.fillRect(0, 0, w, h)
    const s = 46, cols = 6, rows = 8, x0 = (w - cols * s) / 2, y0 = 120
    const shown = Math.min(cols * rows, Math.floor(t * 4))
    sg.save()
    // silhouette du cardigan
    sg.beginPath(); sg.moveTo(x0 - 40, y0 + 30); sg.lineTo(x0, y0); sg.lineTo(x0 + cols * s, y0); sg.lineTo(x0 + cols * s + 40, y0 + 30)
    sg.lineTo(x0 + cols * s + 40, y0 + rows * s); sg.lineTo(x0 - 40, y0 + rows * s); sg.closePath(); sg.clip()
    for (let i = 0; i < shown; i++) {
      const r = Math.floor(i / cols), c = i % cols, pal = GRANNY_PALETTES[(r * 2 + c) % GRANNY_PALETTES.length]
      granny(sg, x0 + c * s - 20 * (c === 0) , y0 + r * s, s + 20 * (c === 0 || c === cols - 1), pal, seeded(i))
    }
    sg.restore()
    sg.strokeStyle = '#231b1d'; sg.lineWidth = 3; sg.beginPath(); sg.moveTo(w / 2, y0); sg.lineTo(w / 2, y0 + rows * s); sg.stroke()
    if (shown >= cols * rows && t > 16) t0 = performance.now() / 1000 // recommence
  }
  const loop = () => { drawShort(performance.now() / 1000 - t0); raf = requestAnimationFrame(loop) }

  return {
    el,
    show(app) {
      if (app === current) return
      current = app
      apps.forEach((a) => a.classList.toggle('on', a.dataset.app === app))
      const feed = el.querySelector('.app.on .feed'); if (feed) feed.scrollTop = 0
      cancelAnimationFrame(feedRaf); if (feed) feedRaf = requestAnimationFrame(scrollFeed)
      if (app === 'video') { if (!player.firstChild) player.innerHTML = `<iframe title="${esc(TUTO.title)} — ${esc(TUTO.author)}" src="https://www.youtube-nocookie.com/embed/${TUTO.id}?autoplay=1&mute=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>` }
      else player.replaceChildren()
      cancelAnimationFrame(raf)
      if (app === 'shorts') { t0 = performance.now() / 1000; loop() }
    },
    // les dates de la carte arrivent en notifications, l'une après l'autre, en haut de l'écran
    notify(dates) {
      timers.forEach(clearTimeout); timers = []
      notifs.replaceChildren()
      dates.forEach((m, i) => timers.push(setTimeout(() => {
        const n = document.createElement('div'); n.className = 'notif'
        n.innerHTML = `<i aria-hidden="true"><img src="${thumbs[i % thumbs.length]}" alt=""></i><div><small>Histoire du crochet · maintenant</small><b>${esc(m.y)}</b><span>${esc(m.t)}</span></div>`
        notifs.prepend(n)
      }, 500 + i * 900)))
    },
    stop() { current = null; player.replaceChildren(); cancelAnimationFrame(raf); cancelAnimationFrame(feedRaf); timers.forEach(clearTimeout); notifs.replaceChildren(); apps.forEach((a) => a.classList.remove('on')) },
  }
}
