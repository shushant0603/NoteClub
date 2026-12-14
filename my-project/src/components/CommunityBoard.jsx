import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, ArrowUp, Bookmark, BookOpen, Check, ChevronRight,
  Clock3, Flame, Heart, Lightbulb, LoaderCircle, LockKeyhole, MessageCircle, PenLine, Plus,
  Send, Sparkles, Trophy, UsersRound, X,
} from 'lucide-react'
import WritingCoach from './WritingCoach.jsx'
import {
  clearWritingDraft, getUserStorageId, loadWritingDraft, queueWritingPost, saveWritingDraft,
} from '../services/offlineStorage.js'
import {
  addCommunityPostComment, analyzeWriting, createTopicSuggestion, deleteCommunityPostComment,
  getCommunityFeed, getCommunityPostComments, getDailyTopics, getGrammarPoll, getLeaderboard,
  getSavedCommunityPosts, getTopicSuggestions, getWritingHistory, publishWriting,
  setCommunityPostLike, setCommunityPostSaved, setWritingEntryVisibility,
  toggleTopicSuggestionUpvote, voteInGrammarPoll,
} from '../services/api.js'
import './CommunityBoard.css'

const categories = [
  { value: 'all', label: 'All writing' },
  { value: 'today', label: "Today's Topic" },
  { value: 'journal', label: 'Journal' },
  { value: 'email', label: 'Email' },
  { value: 'opinion', label: 'Opinion' },
  { value: 'story', label: 'Story' },
]

const composerCategories = [
  { value: 'today', label: "Today's Topic" },
  { value: 'journal', label: 'Journal' },
  { value: 'email', label: 'Email' },
  { value: 'freewrite', label: 'Free Write' },
]

const samplePosts = [
  {
    _id: 'sample-post-one',
    demo: true,
    category: 'journal',
    title: 'The chai stall that knows my order',
    content: 'There is a little chai stall near my metro stop. The uncle there remembers that I like less sugar, even though I only visit twice a week. This morning he had my cup ready before I asked. It made a busy Tuesday feel a little softer.',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    author: 'Aarav Mehta',
    analysis: { score: 88, feedback: 'Your small details make this moment feel personal and warm.' },
    likeCount: 12,
    commentCount: 2,
    demoComments: [
      { id: 'one-a', author: 'Mina Park', content: '“A little softer” is such a lovely phrase.', kind: 'cheer', createdAt: new Date().toISOString() },
      { id: 'one-b', author: 'Luca Bianchi', content: 'The uncle there remembers… feels natural and clear.', kind: 'grammar_tip', createdAt: new Date().toISOString() },
    ],
  },
  {
    _id: 'sample-post-two',
    demo: true,
    category: 'email',
    title: 'A polite way to ask for a little more time',
    content: 'Hi Riya, I am putting the finishing touches on the report and would appreciate one extra day to check the figures. Would it be possible to send it by Thursday morning instead? Thank you for understanding.',
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    author: 'Maya Rao',
    analysis: { score: 94, feedback: 'Clear, friendly, and specific. Your request is easy to understand and respond to.' },
    likeCount: 8,
    commentCount: 1,
    demoComments: [
      { id: 'two-a', author: 'Noah Williams', content: '“Would it be possible…” is a useful polite phrase.', kind: 'grammar_tip', createdAt: new Date().toISOString() },
    ],
  },
  {
    _id: 'sample-post-three',
    demo: true,
    category: 'story',
    title: 'The last train was already moving',
    content: 'I ran down the platform, one shoe untied and my umbrella bumping against my shoulder. Just as the doors began to close, a woman inside held up my forgotten notebook. We both laughed, and somehow I made it home with my story still in one piece.',
    createdAt: new Date(Date.now() - 9 * 60 * 60 * 1000).toISOString(),
    author: 'Zoya Khan',
    analysis: { score: 91, feedback: 'A lively scene with a satisfying little twist at the end.' },
    likeCount: 19,
    commentCount: 2,
    demoComments: [
      { id: 'three-a', author: 'Aarav Mehta', content: 'I could picture the whole platform. Great pacing!', kind: 'cheer', createdAt: new Date().toISOString() },
      { id: 'three-b', author: 'Elena García', content: '“Somehow I made it home” gives the ending a nice voice.', kind: 'cheer', createdAt: new Date().toISOString() },
    ],
  },
  {
    _id: 'sample-post-four',
    demo: true,
    category: 'opinion',
    title: 'A quiet commute is a small kind of luxury',
    content: 'I used to fill every train ride with videos and messages. Last week my headphones ran out of battery, so I watched the city go by instead. I noticed a bookshop I had never seen before. Maybe a little quiet helps us find things we were rushing past.',
    createdAt: new Date(Date.now() - 16 * 60 * 60 * 1000).toISOString(),
    author: 'Noah Williams',
    analysis: { score: 90, feedback: 'Your final sentence neatly connects the observation to your main idea.' },
    likeCount: 15,
    commentCount: 1,
    demoComments: [
      { id: 'four-a', author: 'Maya Rao', content: '“Find things we were rushing past” — keeping this one.', kind: 'cheer', createdAt: new Date().toISOString() },
    ],
  },
  {
    _id: 'sample-post-five',
    demo: true,
    category: 'today',
    title: 'A celebration that fit around our kitchen table',
    content: 'When my cousin finished her final exam, we celebrated with homemade noodles and a tiny cake from the bakery downstairs. Nobody made a speech. We just sat around the kitchen table, telling old stories until it got late. It was simple, and that is why I would relive it.',
    createdAt: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
    author: 'Elena García',
    analysis: { score: 93, feedback: 'Warm sensory details make this celebration feel lived-in and personal.' },
    likeCount: 23,
    commentCount: 1,
    demoComments: [
      { id: 'five-a', author: 'Zoya Khan', content: 'This is such a good reminder. Thank you for sharing.', kind: 'cheer', createdAt: new Date().toISOString() },
    ],
  },
]

const wordCatalog = [
  { word: 'unassuming', pronunciation: '/ˌʌn.əˈsjuː.mɪŋ/', meaning: 'quietly confident; not trying to impress', example: 'The small café was unassuming, but the coffee was unforgettable.' },
  { word: 'resilient', pronunciation: '/rɪˈzɪl.i.ənt/', meaning: 'able to recover after difficulty', example: 'She stayed resilient and kept practising after a tough week.' },
  { word: 'serendipity', pronunciation: '/ˌser.ənˈdɪp.ə.ti/', meaning: 'finding something lovely without looking for it', example: 'Meeting my old classmate at the bookshop was pure serendipity.' },
  { word: 'contemplate', pronunciation: '/ˈkɒn.təm.pleɪt/', meaning: 'to think about something carefully', example: 'I like to contemplate the day on my walk home.' },
  { word: 'vivid', pronunciation: '/ˈvɪv.ɪd/', meaning: 'clear, bright, and full of detail', example: 'He gave a vivid description of his first day in Delhi.' },
  { word: 'gratitude', pronunciation: '/ˈɡræt.ɪ.tjuːd/', meaning: 'the feeling of being thankful', example: 'Writing one line of gratitude helps me notice small wins.' },
  { word: 'unwind', pronunciation: '/ʌnˈwaɪnd/', meaning: 'to relax after a busy time', example: 'A slow evening walk helps me unwind after work.' },
]

const fallbackLeaders = [
  { id: 'leader-1', name: 'Maya Rao', posts: 8, cheers: 28, streak: 6 },
  { id: 'leader-2', name: 'Aarav Mehta', posts: 6, cheers: 22, streak: 4 },
  { id: 'leader-3', name: 'Zoya Khan', posts: 5, cheers: 19, streak: 3 },
]

function localDayKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function shiftDay(dayKey, amount) {
  const [year, month, day] = dayKey.split('-').map(Number)
  const date = new Date(year, month - 1, day, 12)
  date.setDate(date.getDate() + amount)
  return localDayKey(date)
}

function calculateStats(entries, dayKey) {
  const writtenDays = new Set(entries.map((entry) => localDayKey(new Date(entry.createdAt))))
  const today = new Date(`${dayKey}T12:00:00`)
  const weekStart = new Date(today)
  const mondayOffset = (weekStart.getDay() + 6) % 7
  weekStart.setDate(weekStart.getDate() - mondayOffset)
  const weeklyPosts = entries.filter((entry) => new Date(entry.createdAt) >= weekStart).length
  let cursor = writtenDays.has(dayKey) ? dayKey : shiftDay(dayKey, -1)
  let streak = 0
  while (writtenDays.has(cursor)) {
    streak += 1
    cursor = shiftDay(cursor, -1)
  }
  return { streak, weeklyPosts }
}

function categoryLabel(category) {
  return {
    today: "Today's Topic", journal: 'Journal', email: 'Email', opinion: 'Opinion',
    story: 'Story', freewrite: 'Free Write', essay: 'Essay', exam: 'Exam',
    general: 'Free Write',
  }[category] || 'Writing'
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'W'
}

function getWordCount(text) {
  return text.trim() ? text.trim().split(/\s+/).length : 0
}

function getTodayWord(dayKey) {
  const date = new Date(`${dayKey}T12:00:00`)
  const day = Math.floor(date.getTime() / 86400000)
  return wordCatalog[((day % wordCatalog.length) + wordCatalog.length) % wordCatalog.length]
}

function AppNotice({ error, notice, onClose }) {
  if (!error && !notice) return null
  return (
    <div className={error ? 'board-alert board-alert-error' : 'board-alert board-alert-success'} role={error ? 'alert' : 'status'}>
      <span>{error || notice}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss message"><X size={14} /></button>
    </div>
  )
}

function CommunityBoard({
  currentUser, activePage, onPageChange, searchTerm, weeklyPosts, onStatsChange,
  isOnline, onQueueChange,
}) {
  const userStorageId = getUserStorageId(currentUser)
  const [storedDraft] = useState(() => loadWritingDraft(userStorageId))
  const [dayKey, setDayKey] = useState(() => localDayKey())
  const [todayTopic, setTodayTopic] = useState(null)
  const [archive, setArchive] = useState([])
  const [posts, setPosts] = useState([])
  const [savedPosts, setSavedPosts] = useState([])
  const [category, setCategory] = useState('all')
  const [loadingFeed, setLoadingFeed] = useState(true)
  const [loadingWidgets, setLoadingWidgets] = useState(true)
  const [poll, setPoll] = useState(null)
  const [voting, setVoting] = useState(false)
  const [leaders, setLeaders] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [suggestionOpen, setSuggestionOpen] = useState(false)
  const [suggestionTitle, setSuggestionTitle] = useState('')
  const [suggestionDescription, setSuggestionDescription] = useState('')
  const [savingSuggestion, setSavingSuggestion] = useState(false)
  const [draftCategory, setDraftCategory] = useState(() => storedDraft?.category || 'today')
  const [draftTopic, setDraftTopic] = useState(() => storedDraft?.topic || null)
  const [draftTitle, setDraftTitle] = useState(() => storedDraft?.title || '')
  const [draftContent, setDraftContent] = useState(() => storedDraft?.content || '')
  const [quickReview, setQuickReview] = useState(null)
  const [reviewing, setReviewing] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [demoInteractions, setDemoInteractions] = useState({})
  const [readingPostId, setReadingPostId] = useState('')
  const [readingReturnPage, setReadingReturnPage] = useState('feed')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const tomorrowKey = useMemo(() => shiftDay(dayKey, 1), [dayKey])
  const suggestionDayKey = tomorrowKey
  const wordOfDay = useMemo(() => getTodayWord(dayKey), [dayKey])

  useEffect(() => {
    try {
      saveWritingDraft(userStorageId, {
        category: draftCategory,
        topic: draftTopic,
        title: draftTitle,
        content: draftContent,
      })
    } catch (storageError) {
      setError(storageError.message || 'This device could not save your draft.')
    }
  }, [userStorageId, draftCategory, draftTopic, draftTitle, draftContent])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentDay = localDayKey()
      setDayKey((previous) => previous === currentDay ? previous : currentDay)
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true
    Promise.allSettled([
      getDailyTopics(dayKey),
      getGrammarPoll(dayKey),
      getLeaderboard(),
      getTopicSuggestions(tomorrowKey),
      getWritingHistory(),
    ]).then((results) => {
      if (!active) return
      const [topicsResult, pollResult, leadersResult, suggestionsResult, historyResult] = results
      const failures = results.filter((result) => result.status === 'rejected')
      if (topicsResult.status === 'fulfilled') {
        setTodayTopic(topicsResult.value.today)
        setArchive(topicsResult.value.archive)
        setDraftTopic(storedDraft?.topic || topicsResult.value.today)
      }
      if (pollResult.status === 'fulfilled') setPoll(pollResult.value)
      if (leadersResult.status === 'fulfilled') setLeaders(leadersResult.value)
      if (suggestionsResult.status === 'fulfilled') setSuggestions(suggestionsResult.value)
      if (historyResult.status === 'fulfilled') onStatsChange(calculateStats(historyResult.value, dayKey))
      if (!isOnline) {
        setNotice('You are offline. Your writing stays saved on this device.')
      } else if (failures.some((result) => result.reason.response?.status === 404)) {
        setError('The API is running old code. Stop it with Ctrl+C, restart using `npm run dev` in the backend folder, then refresh this page. Groq is only used for AI writing reviews.')
      } else if (failures.length) {
        setError('Some community features could not load. Check the API and MongoDB connection, then retry.')
      }
    }).finally(() => { if (active) setLoadingWidgets(false) })
    return () => { active = false }
  }, [dayKey, tomorrowKey, onStatsChange, storedDraft, isOnline])

  useEffect(() => {
    let active = true
    if (['studio', 'write', 'read'].includes(activePage)) {
      return () => { active = false }
    }
    const timer = window.setTimeout(() => {
      setLoadingFeed(true)
      const request = activePage === 'saved'
        ? getSavedCommunityPosts()
        : getCommunityFeed({
          category: category === 'all' ? undefined : category,
          search: searchTerm.trim() || undefined,
          dayKey,
        })
      request.then((communityPosts) => {
        if (!active) return
        if (activePage === 'saved') setSavedPosts(communityPosts)
        else setPosts(communityPosts)
      }).catch((requestError) => {
        if (active && isOnline) setError(requestError.response?.data?.error || 'Could not load the community feed. Please try again.')
      }).finally(() => { if (active) setLoadingFeed(false) })
    }, searchTerm ? 220 : 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [activePage, category, dayKey, isOnline, searchTerm])

  const refreshStats = useCallback(async (entries) => {
    try {
      onStatsChange(calculateStats(entries || await getWritingHistory(), dayKey))
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Your writing was saved, but progress could not be refreshed.')
    }
  }, [dayKey, onStatsChange])

  const feedItems = useMemo(() => {
    const basePosts = activePage === 'saved' ? savedPosts : posts
    const query = searchTerm.trim().toLowerCase()
    const demos = activePage === 'feed' || activePage === 'today'
      ? samplePosts.filter((post) => {
        const categoryMatches = category === 'all' || (category === 'today'
          ? post.category === 'today'
          : post.category === category)
        const searchMatches = !query || `${post.title} ${post.content} ${post.author}`.toLowerCase().includes(query)
        return categoryMatches && searchMatches
      })
      : activePage === 'saved'
        ? samplePosts.filter((post) => demoInteractions[post._id]?.saved)
        : []
    const combined = [...basePosts, ...demos].map((post) => post.demo
      ? {
        ...post,
        likedByMe: Boolean(demoInteractions[post._id]?.liked),
        savedByMe: Boolean(demoInteractions[post._id]?.saved),
        likeCount: post.likeCount + (demoInteractions[post._id]?.liked ? 1 : 0),
      }
      : post)
    return combined.sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt))
  }, [activePage, category, demoInteractions, posts, savedPosts, searchTerm])

  const readingPost = useMemo(() => {
    if (!readingPostId) return null
    const post = [...posts, ...savedPosts, ...samplePosts].find((item) => item._id === readingPostId)
    if (!post?.demo) return post || null
    return {
      ...post,
      demoComments: [...post.demoComments, ...(demoInteractions[post._id]?.comments || [])],
      likedByMe: Boolean(demoInteractions[post._id]?.liked),
      savedByMe: Boolean(demoInteractions[post._id]?.saved),
      likeCount: post.likeCount + (demoInteractions[post._id]?.liked ? 1 : 0),
    }
  }, [demoInteractions, posts, readingPostId, savedPosts])

  const loadSuggestions = async (targetDay) => {
    try {
      setSuggestions(await getTopicSuggestions(targetDay))
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not load topic ideas.')
    }
  }

  const openSuggestionModal = () => {
    setSuggestionOpen(true)
    loadSuggestions(tomorrowKey)
  }

  const handleSuggestionSubmit = async (event) => {
    event.preventDefault()
    if (savingSuggestion) return
    setSavingSuggestion(true)
    setError('')
    try {
      const suggestion = await createTopicSuggestion({
        dayKey: tomorrowKey,
        title: suggestionTitle.trim(),
        description: suggestionDescription.trim(),
      })
      setSuggestions((current) => [suggestion, ...current])
      setSuggestionTitle('')
      setSuggestionDescription('')
      setNotice('Your topic idea is up for the community to vote on.')
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not submit that topic idea. Please try again.')
    } finally {
      setSavingSuggestion(false)
    }
  }

  const handleSuggestionVote = async (suggestion) => {
    try {
      const result = await toggleTopicSuggestionUpvote(suggestion._id)
      setSuggestions((current) => current.map((item) => item._id === suggestion._id
        ? { ...item, upvoteCount: result.upvoteCount, upvotedByMe: result.upvotedByMe }
        : item))
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not update your vote.')
    }
  }

  const handlePollVote = async (optionIndex) => {
    if (!poll || voting || poll.userVote !== null) return
    setVoting(true)
    try {
      setPoll(await voteInGrammarPoll(dayKey, optionIndex))
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Your poll vote could not be saved.')
    } finally {
      setVoting(false)
    }
  }

  const updatePost = (postId, changes) => {
    const update = (current) => current.map((post) => post._id === postId ? { ...post, ...changes } : post)
    setPosts(update)
    setSavedPosts(update)
  }

  const handleLike = async (post) => {
    if (post.demo) {
      setDemoInteractions((current) => ({
        ...current,
        [post._id]: { ...current[post._id], liked: !post.likedByMe },
      }))
      return
    }
    try {
      const result = await setCommunityPostLike(post._id, !post.likedByMe)
      updatePost(post._id, result)
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not cheer for this post.')
    }
  }

  const handleSave = async (post) => {
    if (post.demo) {
      setDemoInteractions((current) => ({
        ...current,
        [post._id]: { ...current[post._id], saved: !post.savedByMe },
      }))
      return
    }
    try {
      const result = await setCommunityPostSaved(post._id, !post.savedByMe)
      updatePost(post._id, result)
      if (activePage === 'saved' && !result.savedByMe) {
        setSavedPosts((current) => current.filter((saved) => saved._id !== post._id))
      }
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not update your saved posts.')
    }
  }

  const updateDemoComment = (postId, comment, remove = false) => {
    setDemoInteractions((current) => {
      const existing = current[postId]?.comments || []
      return {
        ...current,
        [postId]: {
          ...current[postId],
          comments: remove ? existing.filter((item) => item.id !== comment.id) : [...existing, comment],
        },
      }
    })
  }

  const openPost = (post) => {
    setReadingPostId(post._id)
    setReadingReturnPage(activePage)
    onPageChange('read')
  }

  const getDraftPayload = () => {
    const topic = draftCategory === 'today' ? draftTopic || todayTopic : null
    return {
      category: draftCategory,
      title: draftTitle.trim() || topic?.title || '',
      topic: topic?.description || '',
      dailyTopicKey: topic?.topicKey || '',
      content: draftContent.trim(),
    }
  }

  const draftSignature = (draft) => JSON.stringify(draft)

  const handleQuickReview = async () => {
    if (reviewing || draftContent.trim().length < 20) return
    setReviewing(true)
    setError('')
    setNotice('')
    const draft = getDraftPayload()
    try {
      const entry = await analyzeWriting(draft)
      setQuickReview({ entry, signature: draftSignature(draft) })
      await refreshStats()
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'The AI review could not be completed. Please try again.')
    } finally {
      setReviewing(false)
    }
  }

  const handlePublish = async () => {
    if (publishing || draftContent.trim().length < 20) return
    setPublishing(true)
    setError('')
    setNotice('')
    const draft = getDraftPayload()
    if (!isOnline) {
      try {
        const queuedDraft = draft.category === 'today' && !draft.dailyTopicKey
          ? { ...draft, category: 'freewrite' }
          : draft
        const queuedPosts = queueWritingPost(userStorageId, queuedDraft)
        onQueueChange(queuedPosts)
        clearWritingDraft(userStorageId)
        setQuickReview(null)
        setDraftTitle('')
        setDraftContent('')
        setDraftCategory('today')
        setDraftTopic(todayTopic)
        onPageChange('feed')
        setNotice('Your post is saved on this device. It will only go public when you choose Sync.')
      } catch (storageError) {
        setError(storageError.message || 'This device could not save your post for syncing.')
      }
      setPublishing(false)
      return
    }
    try {
      let entry
      if (quickReview?.signature === draftSignature(draft)) {
        entry = await setWritingEntryVisibility(quickReview.entry._id, true)
      } else {
        entry = await publishWriting(draft)
      }
      const post = {
        ...entry,
        _id: entry._id,
        author: currentUser.name,
        authorId: currentUser._id || currentUser.id,
        likeCount: 0,
        commentCount: 0,
        likedByMe: false,
        savedByMe: false,
      }
      setPosts((current) => [post, ...current.filter((item) => item._id !== post._id)])
      setQuickReview(null)
      setDraftTitle('')
      setDraftContent('')
      setDraftCategory('today')
      setDraftTopic(todayTopic)
      clearWritingDraft(userStorageId)
      onPageChange('feed')
      setCategory('all')
      setNotice('Your writing is live in the community. Nicely done!')
      await refreshStats()
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Your writing could not be posted. Please try again.')
    } finally {
      setPublishing(false)
    }
  }

  const insertVocabulary = (phrase, selectedTopic = todayTopic) => {
    setDraftCategory('today')
    setDraftTopic(selectedTopic)
    setDraftContent((current) => `${current}${current && !/\s$/.test(current) ? ' ' : ''}${phrase} `)
    if (selectedTopic && !draftTitle) setDraftTitle(selectedTopic.title)
    onPageChange('write')
  }

  const beginTopicWriting = (topic) => {
    if (topic) {
      setDraftCategory('today')
      setDraftTopic(topic)
      setDraftTitle(topic.title)
    } else {
      setDraftCategory('freewrite')
      setDraftTopic(null)
      setDraftTitle('')
    }
    onPageChange('write')
  }

  const handleDraftCategoryChange = (value) => {
    setDraftCategory(value)
    if (value === 'today') {
      setDraftTopic(todayTopic)
      setDraftTitle(todayTopic?.title || '')
    } else if (draftCategory === 'today' && draftTitle === draftTopic?.title) {
      setDraftTitle('')
    }
    setQuickReview(null)
  }

  const changePage = (page) => {
    onPageChange(page)
    if (page === 'today') setCategory('today')
    else if (page !== 'feed') setCategory('all')
  }

  const selectCategory = (nextCategory) => {
    setCategory(nextCategory)
    onPageChange('feed')
  }

  return (
    <div className="community-shell">
      <AppNotice error={error} notice={notice} onClose={() => { setError(''); setNotice('') }} />
      <div className={['write', 'read'].includes(activePage) ? 'community-layout writing-focus-layout' : 'community-layout'}>
        {!['write', 'read'].includes(activePage) && <LeftSidebar
          activePage={activePage}
          category={category}
        weeklyPosts={weeklyPosts}
          onPageChange={changePage}
          onCategoryChange={selectCategory}
          />}

        <main className={['write', 'read'].includes(activePage) ? 'community-main writing-focus-main' : 'community-main'}>
          {activePage === 'write' ? (
            <FullPageComposer
              category={draftCategory}
              categories={composerCategories}
              title={draftTitle}
              content={draftContent}
              topic={draftCategory === 'today' ? draftTopic || todayTopic : null}
              topics={archive}
              reviewing={reviewing}
              publishing={publishing}
              quickReview={quickReview?.signature === draftSignature(getDraftPayload()) ? quickReview.entry : null}
              onBack={() => onPageChange('feed')}
              onCategoryChange={handleDraftCategoryChange}
              onTopicChange={(topic) => { setDraftTopic(topic); setDraftTitle(topic?.title || ''); setQuickReview(null) }}
              onTitleChange={(value) => { setDraftTitle(value); setQuickReview(null) }}
              onContentChange={(value) => { setDraftContent(value); setQuickReview(null) }}
              onInsertWord={(word, topic) => insertVocabulary(word, topic)}
              onReview={handleQuickReview}
              onPublish={handlePublish}
            />
          ) : activePage === 'read' ? (
            readingPost ? (
              <ReadPostPage
                post={readingPost}
                onBack={() => onPageChange(readingReturnPage)}
                onLike={handleLike}
                onDemoComment={updateDemoComment}
              />
            ) : <div className="feed-loading"><LoaderCircle size={16} className="spin" /> Opening this post…</div>
          ) : activePage === 'studio' ? (
            <WritingCoach currentUser={currentUser} onEntriesChanged={refreshStats} />
          ) : activePage === 'today' ? (
            <TodayArchive
              todayTopic={todayTopic}
              archive={archive}
              loading={loadingWidgets}
              posts={feedItems.map((post) => post.demo
                ? { ...post, demoComments: [...post.demoComments, ...(demoInteractions[post._id]?.comments || [])] }
                : post)}
              loadingPosts={loadingFeed}
              onWrite={beginTopicWriting}
              onLike={handleLike}
              onSave={handleSave}
              onOpenPost={openPost}
              onDemoComment={updateDemoComment}
            />
          ) : (
            <>
              {activePage === 'feed' && todayTopic && category !== 'today' && (
                <DailyTopicCard topic={todayTopic} onWrite={() => beginTopicWriting(todayTopic)} onInsertWord={insertVocabulary} />
              )}
              {activePage === 'feed' && (
                <WriteEntryCard onOpen={() => beginTopicWriting(todayTopic || draftTopic)} />
              )}
              <section className="feed-section" aria-labelledby="feed-heading">
                <div className="feed-heading-row">
                  <div>
                    <span className="section-eyebrow">{activePage === 'saved' ? 'YOUR READING LIST' : category === 'today' ? 'TODAY’S PROMPT' : 'THE COMMUNITY'}</span>
                    <h1 id="feed-heading">{activePage === 'saved' ? 'Saved for later' : category === 'today' ? "Today's Topic" : 'Fresh words, real people.'}</h1>
                  </div>
                  <span className="feed-count">{feedItems.length} {feedItems.length === 1 ? 'piece' : 'pieces'}</span>
                </div>
                {searchTerm && <p className="search-context">Showing matches for <strong>“{searchTerm}”</strong></p>}
                {loadingFeed && <div className="feed-loading"><LoaderCircle size={16} className="spin" /> Finding good reads…</div>}
                {!loadingFeed && feedItems.length === 0 && (
                  <div className="feed-empty">
                    <span><BookOpen size={22} /></span>
                    <strong>{activePage === 'saved' ? 'Your reading list is ready' : 'A little quiet before the next story'}</strong>
                    <p>{activePage === 'saved' ? 'Bookmark a post you love and it will be waiting here.' : 'Be the first to share a few words in this category.'}</p>
                  </div>
                )}
                <div className="post-list">
                  {feedItems.map((post) => (
                    <CommunityPost
                      key={post._id}
                      post={post.demo ? { ...post, demoComments: [...post.demoComments, ...(demoInteractions[post._id]?.comments || [])] } : post}
                      onLike={handleLike}
                      onSave={handleSave}
                      onOpen={openPost}
                      onDemoComment={updateDemoComment}
                    />
                  ))}
                </div>
              </section>
            </>
          )}
      </main>

      {activePage !== 'studio' && activePage !== 'write' && (
          <RightSidebar
            poll={poll}
            voting={voting}
            leaders={leaders}
            word={wordOfDay}
            suggestions={suggestions}
            suggestionOpen={suggestionOpen}
            suggestionTitle={suggestionTitle}
            suggestionDescription={suggestionDescription}
            savingSuggestion={savingSuggestion}
            suggestionDayKey={suggestionDayKey}
            onVote={handlePollVote}
            onOpenSuggestions={openSuggestionModal}
            onCloseSuggestions={() => setSuggestionOpen(false)}
            onSuggestionTitle={setSuggestionTitle}
            onSuggestionDescription={setSuggestionDescription}
            onSuggestionSubmit={handleSuggestionSubmit}
            onSuggestionVote={handleSuggestionVote}
          />
      )}
      </div>
    </div>
  )
}

function LeftSidebar({ activePage, category, weeklyPosts = 0, onPageChange, onCategoryChange }) {
  const navItems = [
    { id: 'feed', label: 'Community Feed', icon: MessageCircle },
    { id: 'today', label: "Today's Topic", icon: Sparkles },
    { id: 'studio', label: 'Practice Studio', icon: PenLine },
    { id: 'saved', label: 'Saved', icon: Bookmark },
  ]
  const goal = 5
  return (
    <aside className="left-sidebar">
      <nav className="side-nav" aria-label="Workspace">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" className={activePage === id ? 'side-nav-link active' : 'side-nav-link'} onClick={() => onPageChange(id)}>
            <Icon size={16} strokeWidth={1.8} /><span>{label}</span>
            {id === 'today' && <span className="nav-live-dot" aria-label="New topic" />}
          </button>
        ))}
      </nav>
      <div className="sidebar-divider" />
      <div className="sidebar-block">
        <span className="sidebar-heading">EXPLORE BY TYPE</span>
        <div className="category-list">
          {categories.map((item) => (
            <button type="button" key={item.value} className={activePage === 'feed' && category === item.value ? 'category-link active' : 'category-link'} onClick={() => onCategoryChange(item.value)}>
              <span className={`category-dot category-dot-${item.value}`} />{item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="weekly-goal">
        <div className="weekly-goal-heading"><span><Flame size={15} /> Weekly goal</span><strong>{Math.min(weeklyPosts, goal)}/{goal}</strong></div>
        <div className="goal-track"><span style={{ width: `${Math.min(100, (weeklyPosts / goal) * 100)}%` }} /></div>
        <p>{weeklyPosts >= goal ? 'You made it — lovely work!' : `${goal - weeklyPosts} more ${goal - weeklyPosts === 1 ? 'piece' : 'pieces'} to hit your goal`}</p>
      </div>
      <div className="sidebar-note">
        <Sparkles size={14} />
        <p>Small, honest practice beats perfect English.</p>
      </div>
    </aside>
  )
}

function DailyTopicCard({ topic, onWrite, onInsertWord }) {
  const [timeLeft, setTimeLeft] = useState('')
  useEffect(() => {
    const update = () => {
      const now = new Date()
      const midnight = new Date(now)
      midnight.setHours(24, 0, 0, 0)
      const minutes = Math.max(0, Math.floor((midnight - now) / 60_000))
      const hours = Math.floor(minutes / 60)
      setTimeLeft(`${hours}h ${String(minutes % 60).padStart(2, '0')}m left`)
    }
    update()
    const timer = window.setInterval(update, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <section className="daily-topic-card" aria-labelledby="daily-topic-title">
      <div className="daily-topic-top">
        <span className="daily-topic-badge"><Sparkles size={12} /> TODAY’S TOPIC</span>
        <span className="daily-topic-meta"><Clock3 size={13} /> {timeLeft}</span>
      </div>
      <div className="daily-topic-main">
        <div>
          <h2 id="daily-topic-title">{topic.title}</h2>
          <p>{topic.description}</p>
        </div>
        <div className="topic-participants"><UsersRound size={14} /><strong>{topic.participants || 0}</strong><span>wrote today</span></div>
      </div>
      <div className="daily-topic-bottom">
        <div className="vocab-chips">
          <span>TRY A WORD</span>
          {topic.vocabulary?.map((word) => <button type="button" key={word} onClick={() => onInsertWord(word)}>{word}<Plus size={11} /></button>)}
        </div>
        <button className="topic-write-button" type="button" onClick={onWrite}>Write on today’s topic <ArrowRight size={14} /></button>
      </div>
    </section>
  )
}

function WriteEntryCard({ onOpen }) {
  return (
    <section className="write-entry-card" aria-label="Start a community post">
      <span className="write-entry-avatar">✍</span>
      <button type="button" onClick={onOpen}>
        <span>What’s on your mind today?</span><PenLine size={15} />
      </button>
      <span className="write-entry-note"><Sparkles size={12} /> A little AI feedback, if you want it</span>
    </section>
  )
}

function FullPageComposer({
  category, categories: options, title, content, topic, topics, reviewing, publishing, quickReview,
  onBack, onCategoryChange, onTopicChange, onTitleChange, onContentChange, onInsertWord, onReview, onPublish,
}) {
  const textareaRef = useRef(null)
  const wordCount = getWordCount(content)
  const tips = quickReview?.analysis?.corrections?.slice(0, 2) || []

  useEffect(() => {
    textareaRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section className="full-write-page" aria-labelledby="full-write-heading">
      <div className="write-page-topline">
        <button className="write-back-button" type="button" onClick={onBack}><ArrowLeft size={15} /> Back to community</button>
        <span><LockKeyhole size={12} /> Nothing is shared until you post</span>
      </div>

      <header className="full-write-heading">
        <span className="section-eyebrow"><PenLine size={12} /> YOUR WRITING SPACE</span>
        <h1 id="full-write-heading">Take your time.<br /><span>Find the right words.</span></h1>
        <p>There’s no rush and no perfect first draft. Write the way you think; we’ll help you polish it.</p>
      </header>

      <div className="full-write-topic">
        <div className="full-write-topic-top">
          <span className="full-write-topic-label"><Sparkles size={12} /> {category === 'today' ? 'TODAY’S WRITING PROMPT' : 'A THOUGHT OF YOUR OWN'}</span>
          <label className="full-write-category">
            <span className="sr-only">Writing type</span>
            <select value={category} onChange={(event) => onCategoryChange(event.target.value)}>
              {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
            </select>
          </label>
        </div>
        {category === 'today' ? (
          topic ? (
            <>
              <div className="full-write-topic-content">
                <div><h2>{topic.title}</h2><p>{topic.description}</p></div>
                <label className="topic-picker">
                  <span className="sr-only">Choose a daily topic</span>
                  <select value={topic.topicKey} onChange={(event) => onTopicChange(topics.find((item) => item.topicKey === event.target.value))}>
                    {topics.map((item) => <option value={item.topicKey} key={item.topicKey}>{item.dayKey === topic.dayKey ? 'Today' : new Date(`${item.dayKey}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {item.title}</option>)}
                  </select>
                </label>
              </div>
              {!!topic.vocabulary?.length && (
                <div className="full-write-vocabulary"><span>WORDS TO BORROW</span>
                  {topic.vocabulary.map((word) => <button key={word} type="button" onClick={() => onInsertWord(word, topic)}>{word}<Plus size={11} /></button>)}
                </div>
              )}
            </>
          ) : <p className="full-write-no-topic">Loading today’s prompt… You can switch to Free Write while it loads.</p>
        ) : (
          <div className="full-write-free-prompt">
            <BookOpen size={17} />
            <p>No prompt needed. Try writing about one small thing you noticed, learned, or enjoyed today.</p>
          </div>
        )}
      </div>

      <div className="full-editor-card">
        <label className="full-write-title">
          <span>Give your piece a title <small>Optional</small></span>
          <input value={title} onChange={(event) => onTitleChange(event.target.value)} maxLength={120} placeholder="A small moment, a big idea…" />
        </label>
        <label className="sr-only" htmlFor="full-writing-editor">Your writing</label>
        <textarea
          ref={textareaRef}
          id="full-writing-editor"
          className="full-writing-editor"
          value={content}
          onChange={(event) => onContentChange(event.target.value)}
          maxLength={10000}
          placeholder="Start wherever feels easiest…"
          rows={16}
        />
        <div className="full-editor-meta">
          <span>{wordCount} {wordCount === 1 ? 'word' : 'words'} · about {Math.max(1, Math.ceil(wordCount / 180))} min read</span>
          <span>{content.length.toLocaleString()} / 10,000 characters</span>
        </div>
        <div className="full-write-actions">
          <p><span className="public-dot" /> Public after you choose “Post to community”</p>
          <div>
            <button type="button" className="quick-review-button" onClick={onReview} disabled={reviewing || publishing || content.trim().length < 20}>
              {reviewing ? <LoaderCircle size={15} className="spin" /> : <Sparkles size={15} />}
              {reviewing ? 'Reviewing…' : 'AI quick review'}
            </button>
            <button type="button" className="publish-button" onClick={onPublish} disabled={publishing || reviewing || content.trim().length < 20}>
              {publishing ? <LoaderCircle size={15} className="spin" /> : <Send size={14} />}
              {publishing ? 'Posting…' : 'Post to community'}
            </button>
          </div>
        </div>

        {quickReview && (
          <div className="quick-review-result">
            <div className="quick-review-score"><Sparkles size={14} /><strong>{quickReview.analysis.score}</strong><span>/100 AI quick review</span></div>
            {tips.length ? <ul>{tips.map((tip, index) => <li key={`${tip.original}-${index}`}><strong>{tip.suggestion}</strong><span>{tip.explanation}</span></li>)}</ul> : <p>{quickReview.analysis.feedback}</p>}
            <span className="review-saved-note"><Check size={12} /> Review saved privately. Posting will share this writing with the community.</span>
          </div>
        )}
      </div>
      <p className="full-write-footer-note">You’re writing with other learners, not performing for a grade. Keep it kind and keep it yours.</p>
    </section>
  )
}

function ReadPostPage({ post, onBack, onLike, onDemoComment }) {
  return (
    <section className="read-post-page">
      <div className="read-post-topline">
        <button type="button" className="write-back-button" onClick={onBack}><ArrowLeft size={15} /> Back to feed</button>
        <span className="read-post-label"><BookOpen size={13} /> COMMUNITY STORY</span>
      </div>
      <CommunityPost post={post} detail onLike={onLike} onDemoComment={onDemoComment} />
      <p className="read-post-guidance">Read, cheer, and add a thoughtful comment. Every writer is practising.</p>
    </section>
  )
}

function CommunityPost({ post, detail = false, onLike, onSave, onOpen, onDemoComment }) {
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [comments, setComments] = useState(post.demo ? post.demoComments : [])
  const [commentsLoaded, setCommentsLoaded] = useState(Boolean(post.demo))
  const [loadingComments, setLoadingComments] = useState(false)
  const [commentDraft, setCommentDraft] = useState('')
  const [commentKind, setCommentKind] = useState('cheer')
  const [sending, setSending] = useState(false)
  const [commentError, setCommentError] = useState('')

  const toggleComments = async () => {
    if (commentsOpen) {
      setCommentsOpen(false)
      return
    }
    setCommentsOpen(true)
    if (post.demo || commentsLoaded) return
    setLoadingComments(true)
    setCommentError('')
    try {
      setComments(await getCommunityPostComments(post._id))
      setCommentsLoaded(true)
    } catch (requestError) {
      setCommentError(requestError.response?.data?.error || 'Could not load replies.')
    } finally {
      setLoadingComments(false)
    }
  }

  const sendComment = async (event) => {
    event.preventDefault()
    if (!commentDraft.trim() || sending) return
    setSending(true)
    setCommentError('')
    try {
      const comment = post.demo
        ? { id: `demo-${Date.now()}`, author: 'You', content: commentDraft.trim(), kind: commentKind, createdAt: new Date().toISOString(), isMine: true }
        : await addCommunityPostComment(post._id, commentDraft.trim(), commentKind)
      setComments((current) => [...current, comment])
      setCommentsLoaded(true)
      setCommentDraft('')
      if (post.demo) onDemoComment(post._id, comment)
    } catch (requestError) {
      setCommentError(requestError.response?.data?.error || 'Could not add your reply.')
    } finally {
      setSending(false)
    }
  }

  const removeComment = async (comment) => {
    try {
      if (post.demo) onDemoComment(post._id, comment, true)
      else await deleteCommunityPostComment(post._id, comment.id)
      setComments((current) => current.filter((item) => item.id !== comment.id))
    } catch (requestError) {
      setCommentError(requestError.response?.data?.error || 'Could not delete this reply.')
    }
  }

  const author = post.author || post.userId?.name || 'Community writer'
  const title = post.title || post.topic || categoryLabel(post.category)
  const feedback = post.analysis?.feedback

  return (
    <article className={detail ? 'post-card post-card-detail' : 'post-card'}>
      <header className="post-header">
        <span className={`post-avatar post-avatar-${post.demo ? post._id.slice(-3) : 'member'}`}>{initials(author)}</span>
        <div className="post-author">
          <strong>{author}</strong>
          <span>{timeAgo(post.createdAt)}{post.demo && <em> · example</em>}</span>
        </div>
        <span className={`post-category category-pill-${post.category}`}>{categoryLabel(post.category)}</span>
        {post.analysis?.score !== undefined && <span className="post-score"><Sparkles size={11} /> {post.analysis.score}<small>/100</small></span>}
      </header>
      <div className="post-body">
        <h2>{title}</h2>
        <p>{post.content}</p>
      </div>
      {feedback && <div className="post-ai-note"><Sparkles size={13} /><span><strong>AI Coach</strong> {feedback}</span></div>}
      {!detail && <button className="post-read-more" type="button" onClick={() => onOpen?.(post)}>Read full post <ArrowRight size={13} /></button>}
      <footer className="post-actions">
        <button className={post.likedByMe ? 'post-action liked' : 'post-action'} type="button" aria-pressed={Boolean(post.likedByMe)} onClick={() => onLike(post)}>
          <Heart size={15} fill={post.likedByMe ? 'currentColor' : 'none'} /> Cheer <span>{post.likeCount || 0}</span>
        </button>
        <button className={commentsOpen ? 'post-action active' : 'post-action'} type="button" aria-expanded={commentsOpen} onClick={toggleComments}>
          <MessageCircle size={15} /> Comment <span>{commentsLoaded ? comments.length : (post.commentCount ?? 0)}</span>
        </button>
        {!detail && (
          <button className={post.savedByMe ? 'post-action saved' : 'post-action'} type="button" aria-pressed={Boolean(post.savedByMe)} onClick={() => onSave(post)}>
            <Bookmark size={15} fill={post.savedByMe ? 'currentColor' : 'none'} /> <span className="save-label">{post.savedByMe ? 'Saved' : 'Save'}</span>
          </button>
        )}
      </footer>
      {commentsOpen && (
        <section className="comments-panel" aria-label={`Replies to ${title}`}>
          <div className="comments-title"><strong>Kind words & useful notes</strong><span>{comments.length} {comments.length === 1 ? 'reply' : 'replies'}</span></div>
          {loadingComments && <div className="comments-loading"><LoaderCircle size={14} className="spin" /> Loading replies…</div>}
          {commentError && <p className="comment-error" role="alert">{commentError}</p>}
          <div className="comment-list">
            {comments.map((comment) => (
              <div className="comment-item" key={comment.id}>
                <span className="comment-avatar">{initials(comment.author)}</span>
                <div className="comment-copy">
                  <div className="comment-meta"><strong>{comment.author}</strong><span>{timeAgo(comment.createdAt)}</span></div>
                  <span className={comment.kind === 'grammar_tip' ? 'comment-tag grammar-tag' : 'comment-tag cheer-tag'}>
                    {comment.kind === 'grammar_tip' ? <><Lightbulb size={10} /> Grammar Tip</> : <><Heart size={10} /> Cheer</>}
                  </span>
                  <p>{comment.content}</p>
                </div>
                {comment.isMine && <button className="comment-delete" type="button" onClick={() => removeComment(comment)} aria-label="Delete your reply"><X size={13} /></button>}
              </div>
            ))}
          </div>
          <form className="comment-form" onSubmit={sendComment}>
            <label className="sr-only" htmlFor={`comment-kind-${post._id}`}>Reply type</label>
            <select id={`comment-kind-${post._id}`} value={commentKind} onChange={(event) => setCommentKind(event.target.value)}>
              <option value="cheer">👏 Cheer</option>
              <option value="grammar_tip">💡 Grammar Tip</option>
            </select>
            <input maxLength={500} value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} placeholder="Add something kind or helpful…" />
            <button type="submit" disabled={!commentDraft.trim() || sending} aria-label="Send reply">
              {sending ? <LoaderCircle size={14} className="spin" /> : <Send size={14} />}
            </button>
          </form>
        </section>
      )}
    </article>
  )
}

function TodayArchive({ todayTopic, archive, loading, posts, loadingPosts, onWrite, onLike, onSave, onOpenPost, onDemoComment }) {
  return (
    <section className="today-page">
      <div className="today-page-heading">
        <span className="section-eyebrow">A FRESH PROMPT, EVERY DAY</span>
        <h1>Make a little room<br /><span>for your words.</span></h1>
        <p>No perfect answers here. Just a small idea to help you get started.</p>
      </div>
      {todayTopic ? (
        <div className="archive-feature">
          <span className="daily-topic-badge"><Sparkles size={12} /> TODAY’S TOPIC</span>
          <h2>{todayTopic.title}</h2>
          <p>{todayTopic.description}</p>
          <div className="archive-vocabulary">{todayTopic.vocabulary?.map((word) => <span key={word}>{word}</span>)}</div>
          <button type="button" className="topic-write-button" onClick={() => onWrite(todayTopic)}>Write on today’s topic <ArrowRight size={14} /></button>
        </div>
      ) : loading ? (
        <div className="feed-loading"><LoaderCircle size={16} className="spin" /> Finding today’s prompt…</div>
      ) : <div className="feed-empty"><strong>Today’s prompt is taking a moment.</strong><p>Try again once the community service is back online.</p></div>}
      <div className="today-posts-heading">
        <div><span className="section-eyebrow">WRITE ALONGSIDE THE COMMUNITY</span><h2>Today’s stories</h2></div>
        <span>{posts.length} {posts.length === 1 ? 'piece' : 'pieces'}</span>
      </div>
      {loadingPosts && <div className="feed-loading"><LoaderCircle size={15} className="spin" /> Loading today’s writing…</div>}
      {!loadingPosts && !posts.length && <div className="today-posts-empty">No stories yet. Your words could be the first.</div>}
      <div className="post-list today-post-list">
        {posts.map((post) => (
          <CommunityPost
            key={post._id}
            post={post}
            onLike={onLike}
            onSave={onSave}
            onOpen={() => onOpenPost(post)}
            onDemoComment={onDemoComment}
          />
        ))}
      </div>
      <div className="archive-heading"><div><span className="section-eyebrow">KEEP THE MOMENTUM</span><h2>Past topics</h2></div><span>Last {archive.length} days</span></div>
      <div className="archive-list">
        {archive.slice(1).map((topic) => (
          <button type="button" className="archive-item" key={topic.topicKey} onClick={() => onWrite(topic)}>
            <span className="archive-date">{new Date(`${topic.dayKey}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            <span className="archive-topic-copy"><strong>{topic.title}</strong><small>{topic.description}</small></span>
            <span className="archive-participants"><UsersRound size={12} /> {topic.participants || 0}</span>
            <ChevronRight size={15} />
          </button>
        ))}
      </div>
    </section>
  )
}

function RightSidebar({
  poll, voting, leaders, word, suggestions, suggestionOpen, suggestionTitle, suggestionDescription,
  savingSuggestion, suggestionDayKey, onVote, onOpenSuggestions, onCloseSuggestions,
  onSuggestionTitle, onSuggestionDescription, onSuggestionSubmit, onSuggestionVote,
}) {
  const displayedLeaders = leaders.length ? leaders.slice(0, 5) : fallbackLeaders
  return (
    <aside className="right-sidebar">
      <section className="widget poll-widget">
        <div className="widget-heading"><span className="widget-icon poll-icon"><Lightbulb size={15} /></span><div><span className="section-eyebrow">QUICK GRAMMAR</span><h2>Daily mini quiz</h2></div></div>
        {poll ? (
          <>
            <p className="poll-question">{poll.question}</p>
            <div className="poll-options">
              {poll.options.map((option, index) => {
                const selected = poll.userVote === index
                return (
                  <button type="button" className={selected ? 'poll-option selected' : 'poll-option'} key={option} disabled={poll.userVote !== null || voting} onClick={() => onVote(index)}>
                    <span>{option}</span>
                    {poll.userVote !== null && <span className="poll-result" style={{ width: `${poll.percentages[index]}%` }} />}
                    {poll.userVote !== null && <strong>{poll.percentages[index]}%</strong>}
                    {selected && <Check size={13} />}
                  </button>
                )
              })}
            </div>
            {poll.userVote !== null ? <p className="poll-explanation"><Check size={12} /> {poll.explanation}</p> : <span className="poll-hint">Pick one — see how the community voted</span>}
            <span className="poll-total">{poll.totalVotes} {poll.totalVotes === 1 ? 'learner' : 'learners'} voted</span>
          </>
        ) : <div className="widget-loading">{voting ? <LoaderCircle size={14} className="spin" /> : 'Daily quiz will appear here.'}</div>}
      </section>

      <section className="widget word-widget">
        <div className="widget-heading"><span className="widget-icon word-icon"><BookOpen size={15} /></span><div><span className="section-eyebrow">A SMALL VOCAB BOOST</span><h2>Word of the day</h2></div></div>
        <h3>{word.word}</h3>
        <span className="word-pronunciation">{word.pronunciation}</span>
        <p>{word.meaning}</p>
        <blockquote>“{word.example}”</blockquote>
      </section>

      <section className="widget leaderboard-widget">
        <div className="widget-heading"><span className="widget-icon trophy-icon"><Trophy size={15} /></span><div><span className="section-eyebrow">A LITTLE FRIENDLY SPARK</span><h2>Top writers this week</h2></div></div>
        <div className="leader-list">
          {displayedLeaders.map((leader, index) => (
            <div className="leader-row" key={leader.id || leader.name}>
              <span className={`leader-rank leader-rank-${index + 1}`}>{index + 1}</span>
              <span className="leader-avatar">{initials(leader.name)}</span>
              <span className="leader-name"><strong>{leader.name}</strong><small>{leader.posts} {leader.posts === 1 ? 'post' : 'posts'}</small></span>
              <span className="leader-streak"><Flame size={12} /> {leader.streak}</span>
            </div>
          ))}
        </div>
        <p className="leader-note">Showing writers from the last 7 days</p>
      </section>

      <section className="suggest-topic-card">
        <div className="suggest-art"><Sparkles size={17} /><span>?</span></div>
        <div><strong>Got a prompt idea?</strong><p>Help shape tomorrow’s writing topic.</p></div>
        <button type="button" onClick={onOpenSuggestions}>Suggest a topic <ArrowRight size={13} /></button>
      </section>

      {suggestionOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCloseSuggestions() }}>
          <section className="suggestion-modal" role="dialog" aria-modal="true" aria-labelledby="suggestion-title">
            <button className="modal-close" type="button" onClick={onCloseSuggestions} aria-label="Close dialog"><X size={17} /></button>
            <span className="modal-kicker"><Sparkles size={13} /> TOMORROW’S TOPIC</span>
            <h2 id="suggestion-title">What should we write about?</h2>
            <p>Share a prompt that could spark a good story, reflection, or conversation.</p>
            <form onSubmit={onSuggestionSubmit}>
              <label>Topic idea<input required minLength={4} maxLength={120} value={suggestionTitle} onChange={(event) => onSuggestionTitle(event.target.value)} placeholder="e.g. A place that feels like home" /></label>
              <label>A little more detail<textarea required minLength={15} maxLength={500} rows={3} value={suggestionDescription} onChange={(event) => onSuggestionDescription(event.target.value)} placeholder="What could people write about?" /></label>
              <button className="publish-button" type="submit" disabled={savingSuggestion}>{savingSuggestion ? <LoaderCircle size={14} className="spin" /> : <Plus size={14} />} Add your idea</button>
            </form>
            <div className="suggestion-votes">
              <strong>Community ideas</strong>
              {suggestions.length ? suggestions.map((suggestion) => (
                <div className="suggestion-vote-row" key={suggestion._id}>
                  <div><b>{suggestion.title}</b><span>{suggestion.description}</span><small>by {suggestion.author}</small></div>
                  <button className={suggestion.upvotedByMe ? 'upvote-button voted' : 'upvote-button'} type="button" aria-pressed={suggestion.upvotedByMe} onClick={() => onSuggestionVote(suggestion)}>
                    <ArrowUp size={14} /> {suggestion.upvoteCount}
                  </button>
                </div>
              )) : <p className="no-suggestions">No ideas yet. Be the first to add one.</p>}
            </div>
            <span className="suggestion-date">Ideas for {new Date(`${suggestionDayKey}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          </section>
        </div>
      )}
    </aside>
  )
}

function timeAgo(value) {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime())
  const minutes = Math.floor(elapsed / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'yesterday' : `${days}d ago`
}

export default CommunityBoard
