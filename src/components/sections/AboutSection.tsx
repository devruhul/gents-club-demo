import { ArrowUpRight } from 'lucide-react'
import { imageUrl } from '../../data/shop'

export function AboutSection() {
  return <section className="section intro-section" id="about">
    <div className="section-kicker">01 / A LITTLE ABOUT US</div>
    <div className="intro-grid">
      <div><h2>More than a haircut.<br /><em>It's your time.</em></h2></div>
      <div className="intro-text">
        <p className="lead">A neighbourhood barber with an eye for detail and a passion for the craft.</p>
        <p>From timeless scissor work to modern skin fades, we take the time to understand what suits you. No rush, no fuss — just good conversation and a cut you'll feel good in.</p>
        <a href="#contact" className="underlined-link">Come say hello <ArrowUpRight size={15} /></a>
      </div>
    </div>
    <div className="about-image">
      <img src={imageUrl('photo-1503951914875-452162b0f3f1', 1500)} alt="Warm, modern barbershop interior" />
      <div className="image-caption"><b>THE GENT'S CLUB</b><span>GOOD PEOPLE. GREAT GROOMING.</span></div>
    </div>
  </section>
}
