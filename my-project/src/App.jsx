import { useEffect, useState } from 'react'
import AuthScreen from './components/AuthScreen.jsx'
import CommunityBoard from './components/CommunityBoard.jsx'
import Navbar from './components/Navbar.jsx'
import { getCurrentUser } from './services/api.js'
import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(() => Boolean(localStorage.getItem('english_coach_token')))
  const [activePage, setActivePage] = useState('feed')
  const [searchTerm, setSearchTerm] = useState('')
  const [writingStats, setWritingStats] = useState({ streak: 0, weeklyPosts: 0 })

  useEffect(() => {
    let active = true
    if (!localStorage.getItem('english_coach_token')) {
      return () => { active = false }
    }

    getCurrentUser()
      .then((currentUser) => { if (active) setUser(currentUser) })
      .catch((requestError) => {
        if (active && requestError.response?.status === 401) localStorage.removeItem('english_coach_token')
      })
      .finally(() => { if (active) setCheckingSession(false) })

    return () => { active = false }
  }, [])

  const handleAuthenticated = (session) => {
    localStorage.setItem('english_coach_token', session.token)
    setUser(session.user)
  }

  const handleWrite = () => {
    setActivePage('write')
  }

  const handleLogout = () => {
    localStorage.removeItem('english_coach_token')
    setUser(null)
    setActivePage('feed')
    setSearchTerm('')
  }

  return (
    <div className="app-shell min-h-screen bg-[#F7F7F5] text-gray-900">
      {user && (
        <Navbar
          user={user}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          streak={writingStats.streak}
          onWrite={handleWrite}
          onLogout={handleLogout}
        />
      )}
      {checkingSession ? (
        <div className="session-loading" role="status">Loading your workspace…</div>
      ) : !user ? (
        <AuthScreen onAuthenticated={handleAuthenticated} />
      ) : (
        <CommunityBoard
          currentUser={user}
          activePage={activePage}
          onPageChange={setActivePage}
          searchTerm={searchTerm}
          weeklyPosts={writingStats.weeklyPosts}
          onStatsChange={setWritingStats}
        />
      )}
    </div>
  )
}

export default App
