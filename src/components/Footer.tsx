import { Instagram, LayoutDashboard, Scissors } from 'lucide-react'

type FooterProps = { onOpenAdmin: () => void }

export function Footer({ onOpenAdmin }: FooterProps) {
  return <footer className="footer">
    <a className="brand" href="#home"><span className="brand-mark"><Scissors size={21} /></span><span>THE GENT'S <b>CLUB</b><small>BARBERING &amp; GROOMING</small></span></a>
    <p>Good people. Great grooming. East London.</p>
    <div className="footer-right">
      <a href="#services">Services</a><a href="#contact">Contact</a>
      <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram /></a>
      <button onClick={onOpenAdmin} aria-label="Open client area"><LayoutDashboard /></button>
    </div>
    <small className="copyright">© {new Date().getFullYear()} The Gent's Club. Demo website concept.</small>
  </footer>
}
