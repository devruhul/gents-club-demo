import { ArrowUpRight } from 'lucide-react'
import type { Service } from '../../types'
import { serviceCategories } from '../../data/shop'

type ServicesSectionProps = {
  services: Service[]
  filter: string
  onFilterChange: (filter: string) => void
  onBook: (service: string) => void
}

export function ServicesSection({ services, filter, onFilterChange, onBook }: ServicesSectionProps) {
  const visibleServices = filter === 'All' ? services : services.filter(service => service.category === filter)

  return <section className="section services-section" id="services">
    <div className="section-kicker">02 / THE MENU</div>
    <div className="section-heading">
      <div><h2>Good grooming.<br /><em>No guesswork.</em></h2></div>
      <p>Thoughtful services, transparent prices and a little time set aside just for you.</p>
    </div>
    <div className="filters">
      {serviceCategories.map(category => <button key={category} className={filter === category ? 'filter active' : 'filter'} onClick={() => onFilterChange(category)}>{category}</button>)}
    </div>
    <div className="service-grid">
      {visibleServices.map((service, index) => <article className="service-card" key={service.id}>
        <div className="service-number">{String(index + 1).padStart(2, '0')}</div>
        <div className="service-meta">{service.category} <span>·</span> {service.duration} MIN</div>
        <h3>{service.name}</h3><p>{service.detail}</p>
        <div className="service-bottom"><strong>£{service.price}</strong><button aria-label={`Book ${service.name}`} onClick={() => onBook(service.name)}><ArrowUpRight /></button></div>
      </article>)}
    </div>
    <p className="fine-print">Prices are illustrative demo prices. Final prices and service details can be customised for the real business.</p>
  </section>
}
