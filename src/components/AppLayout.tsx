import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'

export default function AppLayout({ email }: { email: string }) {
  return (
    <div className="app-shell">
      <Navbar email={email} />
      <Outlet />
    </div>
  )
}
