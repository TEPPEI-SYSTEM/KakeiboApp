import { NavLink, Outlet } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/', label: 'ホーム', icon: '📊', end: true },
  { to: '/capture', label: '撮影', icon: '📷', end: false },
  { to: '/entry', label: '手入力', icon: '✏️', end: false },
  { to: '/transactions', label: '一覧', icon: '📋', end: false },
  { to: '/settings', label: '設定', icon: '⚙️', end: false },
]

export default function Layout() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>家計簿アプリ</h1>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <nav className="bottom-nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
          >
            <span className="icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
