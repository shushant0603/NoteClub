import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  timeout: 120000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('english_coach_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export async function registerAccount({ name, email, password }) {
  const { data } = await api.post('/api/auth/register', { name, email, password })
  return data
}

export async function loginAccount({ email, password }) {
  const { data } = await api.post('/api/auth/login', { email, password })
  return data
}

export async function getCurrentUser() {
  const { data } = await api.get('/api/auth/me')
  return data.user
}

export async function analyzeWriting(entry) {
  const { data } = await api.post('/api/writing/analyze', entry)
  return data.entry
}

export async function publishWriting(entry) {
  const { data } = await api.post('/api/writing/publish', entry)
  return data.entry
}

export async function getWritingHistory() {
  const { data } = await api.get('/api/writing')
  return data.entries
}

export async function deleteWritingEntry(id) {
  await api.delete(`/api/writing/${encodeURIComponent(id)}`)
}

export async function setWritingEntryVisibility(id, isPublic) {
  const { data } = await api.patch(`/api/writing/${encodeURIComponent(id)}/share`, { isPublic })
  return data.entry
}

export async function getCommunityFeed({ category, search, dayKey } = {}) {
  const { data } = await api.get('/api/community/feed', { params: { category, search, dayKey } })
  return data.posts
}

export async function getSavedCommunityPosts() {
  const { data } = await api.get('/api/community/saved')
  return data.posts
}

export async function getDailyTopics(dayKey) {
  const { data } = await api.get('/api/community/topics', { params: { dayKey } })
  return data
}

export async function getGrammarPoll(dayKey) {
  const { data } = await api.get('/api/community/poll', { params: { dayKey } })
  return data.poll
}

export async function voteInGrammarPoll(dayKey, optionIndex) {
  const { data } = await api.post('/api/community/poll/vote', { dayKey, optionIndex })
  return data.poll
}

export async function getLeaderboard() {
  const { data } = await api.get('/api/community/leaderboard')
  return data.writers
}

export async function getTopicSuggestions(dayKey) {
  const { data } = await api.get('/api/community/topic-suggestions', { params: { dayKey } })
  return data.suggestions
}

export async function createTopicSuggestion(suggestion) {
  const { data } = await api.post('/api/community/topic-suggestions', suggestion)
  return data.suggestion
}

export async function toggleTopicSuggestionUpvote(id) {
  const { data } = await api.patch(`/api/community/topic-suggestions/${encodeURIComponent(id)}/upvote`)
  return data
}

export async function setCommunityPostLike(id, liked) {
  const { data } = await api.patch(`/api/community/posts/${encodeURIComponent(id)}/like`, { liked })
  return data
}

export async function setCommunityPostSaved(id, saved) {
  const { data } = await api.patch(`/api/community/posts/${encodeURIComponent(id)}/save`, { saved })
  return data
}

export async function getCommunityPostComments(id) {
  const { data } = await api.get(`/api/community/posts/${encodeURIComponent(id)}/comments`)
  return data.comments
}

export async function addCommunityPostComment(id, content, kind) {
  const { data } = await api.post(`/api/community/posts/${encodeURIComponent(id)}/comments`, { content, kind })
  return data.comment
}

export async function deleteCommunityPostComment(postId, commentId) {
  await api.delete(`/api/community/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`)
}
