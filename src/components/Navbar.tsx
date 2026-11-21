import { Link, NavLink } from 'react-router-dom'
import { supabase } from '../supabase'
import { Avatar, LogoMark } from '../ui'

export default function Navbar({ email }: { email: string }) {
  return (
    <header className="navbar">
      <div className="navbar-brand">
        <Link to="/" className="navbar-logo">
          <LogoMark />
          <span className="navbar-name text-nav-base">FlowBoard</span>
        </Link>
        <nav className="navbar-nav text-nav-base">
          <NavLink to="/" end>
            Boards
          </NavLink>
          <NavLink to="/design-system" className="navbar-secondary-link">
            Design System
          </NavLink>
        </nav>
      </div>
      <div className="navbar-actions">
        <Avatar name={email} size="navbar" />
        <button type="button" className="navbar-signout text-nav-base text-body-base-medium" onClick={() => void supabase.auth.signOut()}>
          Sign out
        </button>
      </div>
    </header>
  )
}
