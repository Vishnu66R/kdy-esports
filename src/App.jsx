import { useRef, useState } from 'react'

// ===== EDIT YOUR CONTENT HERE =====
const CONTACT = {
  whatsapp: 'https://chat.whatsapp.com/YOUR_GROUP_LINK',
  email: 'contact@kdyesports.com',
  instagram: 'https://instagram.com/YOUR_HANDLE',
  instagramHandle: '@your_handle',
  discord: 'https://discord.gg/YOUR_INVITE',
}

const TOURNAMENTS = {
  ongoing: [
    { name: 'Tournament name', info: 'Game title · Group stage', meta: 'Prize pool: TBA' },
    { name: 'Tournament name', info: 'Game title · Qualifiers', meta: 'Prize pool: TBA' },
    { name: 'Tournament name', info: 'Game title · Playoffs', meta: 'Prize pool: TBA' },
  ],
  upcoming: [
    { name: 'Tournament name', info: 'Game title · Registration open', meta: 'Starts: date TBA' },
    { name: 'Tournament name', info: 'Game title · Registration open', meta: 'Starts: date TBA' },
    { name: 'Tournament name', info: 'Game title · Announced', meta: 'Starts: date TBA' },
  ],
  past: [
    { name: 'Tournament name', info: 'Game title', meta: 'Result: placement TBA' },
    { name: 'Tournament name', info: 'Game title', meta: 'Result: placement TBA' },
    { name: 'Tournament name', info: 'Game title', meta: 'Result: placement TBA' },
  ],
}

const SECTIONS = [
  { key: 'ongoing', title: 'Ongoing tournaments', dot: '', card: 'live', badge: 'LIVE', badgeClass: '' },
  { key: 'upcoming', title: 'Upcoming tournaments', dot: 'gold', card: '', badge: 'SOON', badgeClass: 'gold' },
  { key: 'past', title: 'Past tournaments', dot: 'grey', card: 'done', badge: 'FINISHED', badgeClass: 'grey' },
]

const MEDIA = ['Season highlight reel', 'Match day photos', 'Player interviews', 'Bootcamp vlog', 'Clutch moments']
// ==================================

function Arrows({ onScroll }) {
  return (
    <div className="arrows">
      <button className="arrow" aria-label="Previous" onClick={() => onScroll(-1)}>‹</button>
      <button className="arrow" aria-label="Next" onClick={() => onScroll(1)}>›</button>
    </div>
  )
}

// Horizontal scroller with arrows. `heading` is the node shown on the left.
function Slider({ heading, trackClass = '', rowStyle, children }) {
  const track = useRef(null)
  const scroll = (dir) =>
    track.current.scrollBy({ left: dir * track.current.clientWidth * 0.8 })
  return (
    <>
      <div className="row" style={rowStyle}>
        {heading}
        <Arrows onScroll={scroll} />
      </div>
      <div className={`track ${trackClass}`} ref={track}>{children}</div>
    </>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <header>
      <div className="bar">
        <a href="#home" className="logo brand">
          <img src="/logo.jpeg" alt="KDY Esports logo" />
          <span><b>KDY</b> <i>ESPORTS</i></span>
        </a>
        <button className="menu" aria-label="Open menu" onClick={() => setOpen(!open)}>☰</button>
        <nav className={open ? 'open' : ''}>
          <a href="#tournaments" onClick={close}>Tournaments</a>
          <a href="#media" onClick={close}>Media</a>
          <a href="#contact" className="cta" onClick={close}>Contact us</a>
        </nav>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <div className="hero" id="home">
      <div>
        <h1 className="sr">KDY Esports</h1>
        <img className="herologo" src="/logo.jpeg" alt="KDY Esports logo" />
        <p>Built to compete. Driven to win. Follow our tournament runs, watch our highlights and join the community.</p>
        <div className="btns">
          <a href="#tournaments" className="btn">View tournaments</a>
          <a href="#contact" className="btn alt">Join us</a>
        </div>
      </div>
    </div>
  )
}

function Ticker() {
  const items = ['KDY ESPORTS', 'COMPETE', 'CONQUER']
  const line = Array.from({ length: 4 }).flatMap((_, r) =>
    items.flatMap((t) => [<span key={`${r}${t}s`}>{t}</span>, <em key={`${r}${t}e`}>◆</em>])
  )
  return <div className="ticker"><div>{line}</div></div>
}

function Tournaments() {
  return (
    <section id="tournaments">
      <h2>Tournaments</h2>
      <p className="lead">Swipe or use the arrows to browse. Details pages are coming soon.</p>
      {SECTIONS.map((s) => (
        <Slider
          key={s.key}
          heading={<h3><span className={`dot ${s.dot}`}></span>{s.title}</h3>}
        >
          {TOURNAMENTS[s.key].map((t, i) => (
            <div className={`card ${s.card}`} key={i}>
              <span className={`badge ${s.badgeClass}`}>{s.badge}</span>
              <h4>{t.name}</h4>
              <p>{t.info}</p>
              <div className="meta">{t.meta}</div>
            </div>
          ))}
        </Slider>
      ))}
    </section>
  )
}

function Media() {
  return (
    <section id="media">
      <Slider heading={<h2>Media</h2>} trackClass="media" rowStyle={{ marginTop: 0 }}>
        {MEDIA.map((m) => (
          <a href="#" className="tile" key={m}>{m}</a>
        ))}
      </Slider>
      <p className="lead" style={{ marginTop: '.5rem' }}>Highlights, clips and behind-the-scenes from the KDY camp.</p>
    </section>
  )
}

function Contact() {
  const items = [
    { icon: '💬', title: 'WhatsApp group', text: 'Join our community chat', href: CONTACT.whatsapp, ext: true },
    { icon: '✉️', title: 'Email', text: CONTACT.email, href: `mailto:${CONTACT.email}` },
    { icon: '📸', title: 'Instagram', text: CONTACT.instagramHandle, href: CONTACT.instagram, ext: true },
    { icon: '🎮', title: 'Discord', text: 'Chat and play with us', href: CONTACT.discord, ext: true },
  ]
  return (
    <section id="contact">
      <h2>Contact us</h2>
      <p className="lead">Join the community, ask about trials or talk sponsorships.</p>
      <div className="contact">
        {items.map((c) => (
          <a className="c" key={c.title} href={c.href} {...(c.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            <span className="ic">{c.icon}</span>
            <h3>{c.title}</h3>
            <p>{c.text}</p>
          </a>
        ))}
      </div>
    </section>
  )
}

export default function App() {
  return (
    <>
      <Header />
      <Hero />
      <Ticker />
      <Tournaments />
      <Media />
      <Contact />
      <footer>
        <span className="logo"><b style={{ color: 'var(--gold)' }}>KDY</b> <i style={{ color: 'var(--red)', fontStyle: 'normal' }}>ESPORTS</i></span>
        © 2026 KDY Esports. All rights reserved.
      </footer>
    </>
  )
}
