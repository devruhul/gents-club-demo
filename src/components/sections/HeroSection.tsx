import { ArrowUpRight, Star } from 'lucide-react'

type HeroSectionProps = { onBook: () => void }

export function HeroSection({ onBook }: HeroSectionProps) {
  return <section className="hero" id="home">
    <div className="hero-image" />
    <div className="hero-overlay" />
    <div className="hero-content">
      <p className="eyebrow"><span /> THE ART OF A GOOD CUT</p>
      <h1>Sharp style.<br /><em>Quiet confidence.</em></h1>
      <p className="hero-copy">Considered cuts, precise fades and classic grooming. A proper barber experience, right here in East London.</p>
      <div className="hero-buttons">
        <button className="button button-gold" onClick={onBook}>Book your chair <ArrowUpRight size={17} /></button>
        <a className="text-link" href="#services">Explore services <span>↓</span></a>
      </div>
      <div className="hero-proof">
        <div className="avatars"><span>J</span><span>M</span><span>A</span></div>
        <div><b>Good cuts. Good people.</b><small>Made for your everyday.</small></div>
        <div className="rating"><Star size={14} fill="currentColor" /> 4.9 <small>· Demo rating</small></div>
      </div>
    </div>
    <div className="hero-side-note">EST. 2018 <span>✳</span> EAST LONDON</div>
  </section>
}
