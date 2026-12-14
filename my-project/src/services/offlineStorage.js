function storageKey(userId, suffix) {
  return `note_club_${suffix}_${encodeURIComponent(userId)}`
}

export function getUserStorageId(user) {
  return String(user?._id || user?.id || user?.email || 'guest')
}

export function loadWritingDraft(userId) {
  const value = localStorage.getItem(storageKey(userId, 'draft'))
  if (!value) return null
  const draft = JSON.parse(value)
  if (!draft || typeof draft !== 'object') {
    throw new Error('The saved draft on this device is invalid.')
  }
  return draft
}

export function saveWritingDraft(userId, draft) {
  const isEmpty = !draft.title.trim() && !draft.content.trim()
  if (isEmpty) {
    localStorage.removeItem(storageKey(userId, 'draft'))
    return
  }
  localStorage.setItem(storageKey(userId, 'draft'), JSON.stringify(draft))
}

export function clearWritingDraft(userId) {
  localStorage.removeItem(storageKey(userId, 'draft'))
}

export function getQueuedPosts(userId) {
  const value = localStorage.getItem(storageKey(userId, 'pending_posts'))
  if (!value) return []
  const posts = JSON.parse(value)
  if (!Array.isArray(posts)) {
    throw new Error('The saved post queue on this device is invalid.')
  }
  return posts
}

export function queueWritingPost(userId, draft) {
  const posts = getQueuedPosts(userId)
  const queuedPost = {
    id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    createdAt: new Date().toISOString(),
    draft,
  }
  const updatedPosts = [...posts, queuedPost]
  localStorage.setItem(storageKey(userId, 'pending_posts'), JSON.stringify(updatedPosts))
  return updatedPosts
}

export function removeQueuedPost(userId, postId) {
  const updatedPosts = getQueuedPosts(userId).filter((post) => post.id !== postId)
  localStorage.setItem(storageKey(userId, 'pending_posts'), JSON.stringify(updatedPosts))
  return updatedPosts
}

export function readCachedUser(token) {
  const value = localStorage.getItem('note_club_cached_session')
  if (!value) return null
  const session = JSON.parse(value)
  return session?.token === token && session.user ? session.user : null
}

export function cacheUser(token, user) {
  localStorage.setItem('note_club_cached_session', JSON.stringify({ token, user }))
}

export function clearCachedUser() {
  localStorage.removeItem('note_club_cached_session')
}
