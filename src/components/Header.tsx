import { useState } from 'react'
import { ArrowUpRight, Menu, Scissors, X } from 'lucide-react'

type HeaderProps = { onBook: () => void; onOpenAdmin: () => void }

export function Header({ onBook, onOpenAdmin }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const closeMenu = () => setMobileOpen(false)

  return <>
    <div className="announcement">EAST LONDON · WALK-INS WELCOME · ONLINE BOOKINGS AVAILABLE</div>
    <header className="header">
      <a className="brand" href="#home" onClick={closeMenu}>
        <span className="brand-mark"><Scissors size={21} /></span>
        <span>THE GENT'S <b>CLUB</b><small>BARBERING & GROOMING</small></span>
      </a>
      <nav className={mobileOpen ? 'nav nav-open' : 'nav'}>
        {['Home', 'About', 'Services', 'Gallery', 'Reviews', 'Contact'].map(item =>
          <a key={item} href={`#${item.toLowerCase()}`} onClick={closeMenu}>{item}</a>,
        )}
        <button className="mobile-book" onClick={() => { closeMenu(); onBook() }}>
          Book an appointment <ArrowUpRight size={16} />
        </button>
      </nav>
      <div className="header-actions">
        <button className="admin-link" onClick={onOpenAdmin}>Client area</button>
        <button className="button button-gold header-book" onClick={onBook}>Book now <ArrowUpRight size={16} /></button>
      </div>
      <button className="menu-toggle" aria-label="Toggle navigation" onClick={() => setMobileOpen(open => !open)}>
        {mobileOpen ? <X /> : <Menu />}
      </button>
    </header>
  </>
}
