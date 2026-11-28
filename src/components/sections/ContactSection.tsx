import { ArrowUpRight, Clock, MapPin, Phone } from 'lucide-react'
import type { ReactNode } from 'react'

type ContactItemProps = { icon: ReactNode; title: string; children: ReactNode }

function ContactItem({ icon, title, children }: ContactItemProps) {
  return <div>{icon}<span><b>{title}</b><small>{children}</small></span></div>
}

type ContactSectionProps = { onBook: () => void }

export function ContactSection({ onBook }: ContactSectionProps) {
  return <section className="contact-section" id="contact">
    <div className="contact-inner">
      <div>
        <div className="section-kicker">06 / COME THROUGH</div><h2>Your chair<br />is <em>waiting.</em></h2>
        <p>Drop by, give us a call or book ahead. We'd love to see you.</p>
        <div className="contact-details">
          <ContactItem icon={<MapPin />} title="Find the shop">123 Roman Road, Bethnal Green, London E2 0QN</ContactItem>
          <ContactItem icon={<Phone />} title="Give us a call">020 0000 0000</ContactItem>
          <ContactItem icon={<Clock />} title="Opening hours">Mon–Sat 9:30–18:00 · Sun 10:00–16:00</ContactItem>
        </div>
        <button className="button button-gold" onClick={onBook}>Book an appointment <ArrowUpRight size={16} /></button>
      </div>
      <div className="map-frame">
        <iframe title="Map showing Bethnal Green, London" src="https://www.google.com/maps?q=Bethnal+Green+London&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        <a href="https://www.google.com/maps/search/?api=1&query=Bethnal+Green+London" target="_blank" rel="noreferrer">Get directions <ArrowUpRight size={14} /></a>
      </div>
    </div>
  </section>
}
