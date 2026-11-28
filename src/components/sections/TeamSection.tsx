import { ArrowUpRight } from 'lucide-react'
import { imageUrl } from '../../data/shop'

type TeamSectionProps = { onBook: () => void }

export function TeamSection({ onBook }: TeamSectionProps) {
  return <section className="team-section">
    <div className="section team-inner">
      <div>
        <div className="section-kicker">04 / GOOD HANDS</div><h2>Meet your<br /><em>barbers.</em></h2>
        <p>Good work starts with good people. Choose your barber when you book, or leave it to us.</p>
        <button className="button button-gold" onClick={onBook}>Find your chair <ArrowUpRight size={16} /></button>
      </div>
      <div className="team-cards">
        <article><img src={imageUrl('photo-1500648767791-00dcc994a43e', 700)} alt="Portrait of James" /><b>James</b><small>Senior barber · Fades &amp; scissor cuts</small></article>
        <article><img src={imageUrl('photo-1506794778202-cad84cf45f1d', 700)} alt="Portrait of Malik" /><b>Malik</b><small>Barber · Classic cuts &amp; beard work</small></article>
      </div>
    </div>
  </section>
}
