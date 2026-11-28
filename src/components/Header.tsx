import { useState } from 'react'
import { ArrowUpRight, Menu, Moon, Scissors, Sun, X } from 'lucide-react'

type HeaderProps = { onBook: () => void; onOpenAdmin: () => void; theme: 'dark' | 'light'; onToggleTheme: () => void }

export function Header({ onBook, onOpenAdmin, theme, onToggleTheme }: HeaderProps) {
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
      <button className="theme-toggle" type="button" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button className="menu-toggle" aria-label="Toggle navigation" onClick={() => setMobileOpen(open => !open)}>
        {mobileOpen ? <X /> : <Menu />}
      </button>
    </header>
  </>
}
