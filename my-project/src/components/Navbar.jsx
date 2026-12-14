import { Flame, LogOut, PenLine, Search, Sparkles } from 'lucide-react'
import InstallAppButton from './InstallAppButton.jsx'
import './Navbar.css'

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'Y'
}

function Navbar({
  user, searchTerm, onSearchChange, streak, onWrite, onLogout,
  isOnline, pendingPostCount, syncingPosts, syncMessage, onSyncPosts,
}) {
  return (
    <header className="site-header">
      <nav className="navbar" aria-label="Main navigation">
        <button className="brand" type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Note Club home">
          <span className="brand-mark"><Sparkles size={17} strokeWidth={2.2} /></span>
          <span>Note <span className="brand-accent">Club</span></span>
        </button>

        <label className="navbar-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search writing, topics, people..."
            aria-label="Search community writing"
          />
        </label>

        <div className="navbar-actions">
          {!isOnline && <span className="offline-pill">Offline Mode — drafts saved locally</span>}
          {pendingPostCount > 0 && (
            <button
              className="sync-posts-button"
              type="button"
              onClick={onSyncPosts}
              disabled={!isOnline || syncingPosts}
              title={syncMessage || `${pendingPostCount} post${pendingPostCount === 1 ? '' : 's'} waiting to sync`}
            >
              {syncingPosts ? 'Syncing…' : `Sync ${pendingPostCount}`}
            </button>
          )}
          {syncMessage && <span className="navbar-sync-message" role="status">{syncMessage}</span>}
          <InstallAppButton />
          <span className="streak-chip" title={`${streak} day writing streak`}>
            <Flame size={16} fill={streak ? 'currentColor' : 'none'} />
            <strong>{streak}</strong><span>day streak</span>
          </span>
          <button className="navbar-write" type="button" onClick={onWrite}>
            <PenLine size={15} /><span>Write</span>
          </button>
          <details className="profile-menu">
            <summary aria-label={`Account menu for ${user.name}`}>
              <span className="profile-avatar">{initials(user.name)}</span>
            </summary>
            <div className="profile-dropdown">
              <div><strong>{user.name}</strong><span>{user.email}</span></div>
              <button type="button" onClick={onLogout}><LogOut size={15} /> Sign out</button>
            </div>
          </details>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
