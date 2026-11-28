import { Clock, ShieldCheck, Sparkles, Users } from 'lucide-react'

const features = [
  { icon: ShieldCheck, title: 'Skilled barbers', detail: 'Detail in every cut' },
  { icon: Clock, title: 'On your time', detail: 'Easy appointment requests' },
  { icon: Sparkles, title: 'Good atmosphere', detail: 'Relax, refresh, repeat' },
  { icon: Users, title: 'All are welcome', detail: 'Your chair is waiting' },
]

export function TrustStrip() {
  return <section className="trust-strip">
    {features.map(({ icon: Icon, title, detail }) => <div key={title}>
      <Icon /><span><b>{title}</b><small>{detail}</small></span>
    </div>)}
  </section>
}
