import { useEffect, useState } from 'react'
import AuthScreen from './components/AuthScreen.jsx'
import CommunityBoard from './components/CommunityBoard.jsx'
import Navbar from './components/Navbar.jsx'
import { getCurrentUser, publishWriting } from './services/api.js'
import useOnlineStatus from './hooks/useOnlineStatus.js'
import {
  cacheUser, clearCachedUser, getQueuedPosts, getUserStorageId,
  readCachedUser, removeQueuedPost,
} from './services/offlineStorage.js'
import './App.css'

function App() {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('english_coach_token')
    return token && !navigator.onLine ? readCachedUser(token) : null
  })
  const [checkingSession, setCheckingSession] = useState(() => (
    Boolean(localStorage.getItem('english_coach_token')) && navigator.onLine
  ))
  const [activePage, setActivePage] = useState('feed')
  const [searchTerm, setSearchTerm] = useState('')
  const [writingStats, setWritingStats] = useState({ streak: 0, weeklyPosts: 0 })
  const [pendingPosts, setPendingPosts] = useState(() => (
    user ? getQueuedPosts(getUserStorageId(user)) : []
  ))
  const [syncingPosts, setSyncingPosts] = useState(false)
  const [syncMessage, setSyncMessage] = useState('')
  const isOnline = useOnlineStatus()
  const userStorageId = getUserStorageId(user)

  const setAuthenticatedUser = (currentUser) => {
    setUser(currentUser)
    setPendingPosts(currentUser ? getQueuedPosts(getUserStorageId(currentUser)) : [])
  }

  useEffect(() => {
    let active = true
    const token = localStorage.getItem('english_coach_token')
    if (!token) {
      return () => { active = false }
    }

    if (!navigator.onLine) return () => { active = false }

    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          cacheUser(token, currentUser)
          setAuthenticatedUser(currentUser)
        }
      })
      .catch((requestError) => {
        if (!active) return
        if (requestError.response?.status === 401) {
          localStorage.removeItem('english_coach_token')
          clearCachedUser()
        } else {
          setAuthenticatedUser(readCachedUser(token))
        }
      })
      .finally(() => { if (active) setCheckingSession(false) })

    return () => { active = false }
  }, [])

  const handleAuthenticated = (session) => {
    localStorage.setItem('english_coach_token', session.token)
    cacheUser(session.token, session.user)
    setAuthenticatedUser(session.user)
  }

  const handleQueueChange = (updatedPosts) => {
    setPendingPosts(updatedPosts)
    setSyncMessage('')
  }

  const handleSyncPosts = async () => {
    if (!isOnline || syncingPosts || !pendingPosts.length) return
    setSyncingPosts(true)
    setSyncMessage('')
    let remainingPosts = pendingPosts
    try {
      for (const queuedPost of pendingPosts) {
        await publishWriting(queuedPost.draft)
        remainingPosts = removeQueuedPost(userStorageId, queuedPost.id)
        setPendingPosts(remainingPosts)
      }
      setSyncMessage('Your queued writing is now live.')
    } catch (requestError) {
      setSyncMessage(requestError.response?.data?.error || 'Sync stopped. Your remaining posts are still saved on this device.')
    } finally {
      setSyncingPosts(false)
    }
  }

  const handleWrite = () => {
    setActivePage('write')
  }

  const handleLogout = () => {
    localStorage.removeItem('english_coach_token')
    clearCachedUser()
    setUser(null)
    setPendingPosts([])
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
          isOnline={isOnline}
          pendingPostCount={pendingPosts.length}
          syncingPosts={syncingPosts}
          syncMessage={syncMessage}
          onSyncPosts={handleSyncPosts}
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
          isOnline={isOnline}
          onQueueChange={handleQueueChange}
        />
      )}
    </div>
  )
}

export default App
