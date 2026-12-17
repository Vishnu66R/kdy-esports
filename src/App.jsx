import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchTournament } from './lib/tournamentsApi'
import TournamentCard from './components/tournaments/TournamentCard'
import TournamentDetailsModal from './components/tournaments/TournamentDetailsModal'
import RegistrationFormModal from './components/tournaments/RegistrationFormModal'
import RegisteredTeamsModal from './components/tournaments/RegisteredTeamsModal'

// ===== EDIT YOUR CONTENT HERE =====
const CONTACT = {
  whatsapp: 'https://chat.whatsapp.com/YOUR_GROUP_LINK',
  email: 'contact@kdyesports.com',
  instagram: 'https://instagram.com/YOUR_HANDLE',
  instagramHandle: '@your_handle',
  discord: 'https://discord.gg/YOUR_INVITE',
}

const TRIAL_TOURNAMENT_SLUG = 'kdy-admin-trial-cup'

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
          <img src="/logo.png" alt="KDY Esports logo" />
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
      <div className="hero-inner">
        <h1 className="sr">KDY Esports</h1>
        <img className="herologo" src="/logo.png" alt="KDY Esports logo" />
        <div className="hero-divider" aria-hidden="true">
          <span className="hero-divider-line" />
          <span className="hero-divider-diamond" />
          <span className="hero-divider-line" />
        </div>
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
  const [tournament, setTournament] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeModal, setActiveModal] = useState(null) // null | 'details' | 'register' | 'teams'
  const controllerRef = useRef(null)

  const loadTournament = useCallback(async () => {
    if (controllerRef.current) {
      controllerRef.current.abort()
    }
    const controller = new AbortController()
    controllerRef.current = controller

    setLoading((prev) => (tournament ? prev : true))
    setError('')

    try {
      const data = await fetchTournament(TRIAL_TOURNAMENT_SLUG, {
        signal: controller.signal,
      })
      if (!controller.signal.aborted) {
        setTournament(data)
        setLoading(false)
      }
    } catch (err) {
      if (err?.name === 'AbortError') return
      setError(err?.message || 'Unable to load tournament details.')
      setLoading(false)
    }
  }, [tournament])

  useEffect(() => {
    const controller = new AbortController()
    controllerRef.current = controller

    fetchTournament(TRIAL_TOURNAMENT_SLUG, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setTournament(data)
          setLoading(false)
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return
        setError(err?.message || 'Unable to load tournament details.')
        setLoading(false)
      })

    return () => controller.abort()
  }, [])

  const handleSlotsSync = useCallback((counts) => {
    setTournament((prev) => (prev ? { ...prev, ...counts } : prev))
  }, [])

  return (
    <section id="tournaments">
      <h2>Tournaments</h2>
      <p className="lead">
        Click a tournament below to view rules, register your team, or track live registered slots.
      </p>

      <div className="row">
        <h3>
          <span className="dot"></span>Ongoing Tournaments
        </h3>
      </div>

      <div className="kdy-empty-card">
        No ongoing tournaments right now. Check out our upcoming events below.
      </div>

      <div className="row">
        <h3>
          <span className="dot gold"></span>Upcoming Tournaments
        </h3>
      </div>

      <div className="kdy-tournaments-grid">
        <TournamentCard
          tournament={tournament}
          loading={loading}
          error={error}
          onRetry={loadTournament}
          onOpen={() => setActiveModal('details')}
        />
      </div>

      <div className="row">
        <h3>
          <span className="dot grey"></span>Past Tournaments
        </h3>
      </div>

      <div className="kdy-empty-card">
        No past tournaments recorded yet. Completed events and results will appear here.
      </div>

      {activeModal === 'details' && tournament && (
        <TournamentDetailsModal
          tournament={tournament}
          onClose={() => setActiveModal(null)}
          onRegisterClick={() => setActiveModal('register')}
          onViewTeamsClick={() => setActiveModal('teams')}
        />
      )}

      {activeModal === 'register' && tournament && (
        <RegistrationFormModal
          tournament={tournament}
          onClose={() => setActiveModal(null)}
          onSuccess={loadTournament}
          onViewTeams={() => setActiveModal('teams')}
        />
      )}

      {activeModal === 'teams' && (
        <RegisteredTeamsModal
          slug={TRIAL_TOURNAMENT_SLUG}
          tournamentName={tournament?.name || 'KDY ADMIN TRIAL CUP'}
          onClose={() => setActiveModal(null)}
          onSlotsSync={handleSlotsSync}
        />
      )}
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
