const express = require('express')
const mongoose = require('mongoose')
const authenticate = require('../middleware/authenticate')
const GrammarPoll = require('../models/GrammarPoll')
const TopicSuggestion = require('../models/TopicSuggestion')
const User = require('../models/User')
const WritingComment = require('../models/WritingComment')
const WritingSubmission = require('../models/WritingSubmission')
const { isValidDayKey, pollForDay, topicArchive, topicForDay } = require('../services/communityContent')

const router = express.Router()
const categories = new Set(['today', 'journal', 'email', 'opinion', 'story', 'freewrite', 'essay', 'exam', 'general'])

router.use(authenticate)

function requestDayKey(request) {
  const dayKey = request.query.dayKey || new Date().toISOString().slice(0, 10)
  return isValidDayKey(dayKey) ? dayKey : null
}

function pollResult(poll, userId) {
  const voteCounts = poll.options.map((_, optionIndex) =>
    poll.votes.filter((vote) => vote.optionIndex === optionIndex).length)
  const totalVotes = voteCounts.reduce((total, count) => total + count, 0)
  const userVote = poll.votes.find((vote) => vote.userId.toString() === userId)?.optionIndex ?? null
  return {
    dayKey: poll.dayKey,
    question: poll.question,
    options: poll.options,
    correctIndex: userVote === null ? null : poll.correctIndex,
    explanation: userVote === null ? '' : poll.explanation,
    voteCounts,
    percentages: voteCounts.map((count) => totalVotes ? Math.round((count / totalVotes) * 100) : 0),
    totalVotes,
    userVote,
  }
}

async function ensurePoll(dayKey) {
  const definition = pollForDay(dayKey)
  try {
    return await GrammarPoll.findOneAndUpdate(
      { dayKey },
      { $setOnInsert: definition },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    )
  } catch (error) {
    if (error.code !== 11000) throw error
    return GrammarPoll.findOne({ dayKey })
  }
}

async function serializePosts(posts, userId) {
  if (!posts.length) return []
  const comments = await WritingComment.aggregate([
    { $match: { submissionId: { $in: posts.map((post) => post._id) } } },
    { $group: { _id: '$submissionId', count: { $sum: 1 } } },
  ])
  const commentCounts = new Map(comments.map((comment) => [comment._id.toString(), comment.count]))
  return posts.map(({ likedBy = [], savedBy = [], ...post }) => ({
    ...post,
    author: post.userId?.name || 'English Coach learner',
    authorId: post.userId?._id?.toString() || '',
    userId: undefined,
    likeCount: likedBy.length,
    likedByMe: likedBy.some((likedUserId) => likedUserId.toString() === userId),
    savedByMe: savedBy.some((savedUserId) => savedUserId.toString() === userId),
    commentCount: commentCounts.get(post._id.toString()) || 0,
  }))
}

async function findPublicPosts(filter, userId, limit = 50) {
  const posts = await WritingSubmission.find({ isPublic: true, ...filter })
    .select('category title topic content analysis dailyTopicKey userId likedBy savedBy createdAt')
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('userId', 'name')
    .lean()
  return serializePosts(posts, userId)
}

router.get('/feed', async (request, response, next) => {
  try {
    const filter = {}
    const { category, search = '' } = request.query
    if (category) {
      if (!categories.has(category)) return response.status(400).json({ success: false, error: 'Choose a valid feed category.' })
      if (category === 'today') {
        const dayKey = requestDayKey(request)
        if (!dayKey) return response.status(400).json({ success: false, error: 'Choose a valid calendar date.' })
        filter.dailyTopicKey = topicForDay(dayKey).topicKey
      } else {
        filter.category = category
      }
    }

    if (typeof search === 'string' && search.trim()) {
      const safeSearch = search.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      filter.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { topic: { $regex: safeSearch, $options: 'i' } },
        { content: { $regex: safeSearch, $options: 'i' } },
      ]
    }
    const posts = await findPublicPosts(filter, request.userId)
    return response.json({ success: true, posts })
  } catch (error) {
    return next(error)
  }
})

router.get('/saved', async (request, response, next) => {
  try {
    const posts = await findPublicPosts({ savedBy: request.userId }, request.userId)
    return response.json({ success: true, posts })
  } catch (error) {
    return next(error)
  }
})

router.get('/topics', async (request, response, next) => {
  try {
    const dayKey = requestDayKey(request)
    if (!dayKey) return response.status(400).json({ success: false, error: 'Choose a valid calendar date.' })
    const archive = topicArchive(dayKey)
    const participation = await WritingSubmission.aggregate([
      { $match: { isPublic: true, dailyTopicKey: { $in: archive.map((topic) => topic.topicKey) } } },
      { $group: { _id: '$dailyTopicKey', participants: { $addToSet: '$userId' } } },
      { $project: { participants: { $size: '$participants' } } },
    ])
    const counts = new Map(participation.map((item) => [item._id, item.participants]))
    const topics = archive.map((topic) => ({
      ...topic,
      participants: counts.get(topic.topicKey) || 0,
    }))
    return response.json({ success: true, today: topics[0], archive: topics })
  } catch (error) {
    return next(error)
  }
})

router.get('/leaderboard', async (_request, response, next) => {
  try {
    const since = new Date()
    since.setUTCDate(since.getUTCDate() - 7)
    const leaders = await WritingSubmission.aggregate([
      { $match: { isPublic: true, createdAt: { $gte: since } } },
      {
        $group: {
          _id: '$userId',
          posts: { $sum: 1 },
          cheers: { $sum: { $size: { $ifNull: ['$likedBy', []] } } },
          days: { $addToSet: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } },
        },
      },
      { $sort: { posts: -1, cheers: -1, _id: 1 } },
      { $limit: 5 },
    ])
    const users = await User.find({ _id: { $in: leaders.map((leader) => leader._id) } }).select('name').lean()
    const names = new Map(users.map((user) => [user._id.toString(), user.name]))
    const today = new Date().toISOString().slice(0, 10)
    const yesterdayDate = new Date()
    yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1)
    const yesterday = yesterdayDate.toISOString().slice(0, 10)
    const writers = leaders.map((leader) => {
      const days = new Set(leader.days)
      let cursor = days.has(today) ? today : yesterday
      let streak = 0
      while (days.has(cursor)) {
        streak += 1
        const previous = new Date(`${cursor}T12:00:00.000Z`)
        previous.setUTCDate(previous.getUTCDate() - 1)
        cursor = previous.toISOString().slice(0, 10)
      }
      return {
        id: leader._id.toString(),
        name: names.get(leader._id.toString()) || 'Community writer',
        posts: leader.posts,
        cheers: leader.cheers,
        streak,
      }
    })
    return response.json({ success: true, writers })
  } catch (error) {
    return next(error)
  }
})

router.get('/poll', async (request, response, next) => {
  try {
    const dayKey = requestDayKey(request)
    if (!dayKey) return response.status(400).json({ success: false, error: 'Choose a valid calendar date.' })
    const poll = await ensurePoll(dayKey)
    return response.json({ success: true, poll: pollResult(poll, request.userId) })
  } catch (error) {
    return next(error)
  }
})

router.post('/poll/vote', async (request, response, next) => {
  try {
    const { dayKey, optionIndex } = request.body || {}
    if (!isValidDayKey(dayKey) || !Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 1) {
      return response.status(400).json({ success: false, error: 'Choose one of the poll answers.' })
    }
    const poll = await ensurePoll(dayKey)
    const existingVote = poll.votes.find((vote) => vote.userId.toString() === request.userId)
    if (!existingVote) {
      await GrammarPoll.updateOne(
        { _id: poll._id, 'votes.userId': { $ne: request.userId } },
        { $push: { votes: { userId: request.userId, optionIndex } } },
      )
    }
    const updatedPoll = await GrammarPoll.findById(poll._id)
    return response.json({ success: true, poll: pollResult(updatedPoll, request.userId) })
  } catch (error) {
    return next(error)
  }
})

router.get('/topic-suggestions', async (request, response, next) => {
  try {
    const dayKey = requestDayKey(request)
    if (!dayKey) return response.status(400).json({ success: false, error: 'Choose a valid calendar date.' })
    const suggestions = await TopicSuggestion.find({ dayKey })
      .sort({ createdAt: -1 })
      .limit(30)
      .populate('userId', 'name')
      .lean()
    return response.json({
      success: true,
      suggestions: suggestions.map(({ upvotedBy = [], ...suggestion }) => ({
        ...suggestion,
        author: suggestion.userId?.name || 'Community member',
        upvoteCount: upvotedBy.length,
        upvotedByMe: upvotedBy.some((userId) => userId.toString() === request.userId),
        userId: undefined,
      })),
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/topic-suggestions', async (request, response, next) => {
  try {
    const { dayKey, title, description } = request.body || {}
    if (!isValidDayKey(dayKey) || typeof title !== 'string' || title.trim().length < 4 || title.trim().length > 120) {
      return response.status(400).json({ success: false, error: 'Add a valid date and a topic title between 4 and 120 characters.' })
    }
    if (typeof description !== 'string' || description.trim().length < 15 || description.trim().length > 500) {
      return response.status(400).json({ success: false, error: 'Topic description must be between 15 and 500 characters.' })
    }
    const suggestion = await TopicSuggestion.create({
      dayKey,
      userId: request.userId,
      title: title.trim(),
      description: description.trim(),
      upvotedBy: [request.userId],
    })
    await suggestion.populate('userId', 'name')
    const publicSuggestion = suggestion.toObject()
    delete publicSuggestion.upvotedBy
    return response.status(201).json({
      success: true,
      suggestion: {
        ...publicSuggestion,
        author: suggestion.userId.name,
        upvoteCount: 1,
        upvotedByMe: true,
        userId: undefined,
      },
    })
  } catch (error) {
    return next(error)
  }
})

router.patch('/topic-suggestions/:id/upvote', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ success: false, error: 'Choose a valid topic suggestion.' })
    }
    const suggestion = await TopicSuggestion.findById(request.params.id)
    if (!suggestion) return response.status(404).json({ success: false, error: 'Topic suggestion was not found.' })
    const alreadyVoted = suggestion.upvotedBy.some((userId) => userId.toString() === request.userId)
    await TopicSuggestion.updateOne(
      { _id: suggestion._id },
      alreadyVoted
        ? { $pull: { upvotedBy: request.userId } }
        : { $addToSet: { upvotedBy: request.userId } },
    )
    const updated = await TopicSuggestion.findById(suggestion._id).lean()
    return response.json({
      success: true,
      upvoteCount: updated.upvotedBy.length,
      upvotedByMe: updated.upvotedBy.some((userId) => userId.toString() === request.userId),
    })
  } catch (error) {
    return next(error)
  }
})

router.patch('/posts/:id/like', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ success: false, error: 'Choose a valid community post.' })
    }
    if (typeof request.body?.liked !== 'boolean') {
      return response.status(400).json({ success: false, error: 'Choose whether to cheer for this post.' })
    }
    const update = request.body.liked
      ? { $addToSet: { likedBy: request.userId } }
      : { $pull: { likedBy: request.userId } }
    const post = await WritingSubmission.findOneAndUpdate(
      { _id: request.params.id, isPublic: true },
      update,
      { new: true },
    ).select('likedBy')
    if (!post) return response.status(404).json({ success: false, error: 'Community post was not found.' })
    return response.json({
      success: true,
      likeCount: post.likedBy.length,
      likedByMe: post.likedBy.some((userId) => userId.toString() === request.userId),
    })
  } catch (error) {
    return next(error)
  }
})

router.patch('/posts/:id/save', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id) || typeof request.body?.saved !== 'boolean') {
      return response.status(400).json({ success: false, error: 'Choose a valid community post and save action.' })
    }
    const update = request.body.saved
      ? { $addToSet: { savedBy: request.userId } }
      : { $pull: { savedBy: request.userId } }
    const post = await WritingSubmission.findOneAndUpdate(
      { _id: request.params.id, isPublic: true },
      update,
      { new: true },
    ).select('savedBy')
    if (!post) return response.status(404).json({ success: false, error: 'Community post was not found.' })
    return response.json({
      success: true,
      savedByMe: post.savedBy.some((userId) => userId.toString() === request.userId),
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/posts/:id/comments', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ success: false, error: 'Choose a valid community post.' })
    }
    if (!await WritingSubmission.exists({ _id: request.params.id, isPublic: true })) {
      return response.status(404).json({ success: false, error: 'Community post was not found.' })
    }
    const comments = await WritingComment.find({ submissionId: request.params.id })
      .sort({ createdAt: 1 })
      .limit(100)
      .populate('userId', 'name')
      .lean()
    return response.json({
      success: true,
      comments: comments.map((comment) => ({
        id: comment._id,
        author: comment.userId?.name || 'Community member',
        content: comment.content,
        kind: comment.kind,
        createdAt: comment.createdAt,
        isMine: comment.userId?._id.toString() === request.userId,
      })),
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/posts/:id/comments', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ success: false, error: 'Choose a valid community post.' })
    }
    const { content, kind = 'cheer' } = request.body || {}
    if (typeof content !== 'string' || content.trim().length < 1 || content.trim().length > 500) {
      return response.status(400).json({ success: false, error: 'A reply must be between 1 and 500 characters.' })
    }
    if (kind !== 'grammar_tip' && kind !== 'cheer') {
      return response.status(400).json({ success: false, error: 'Choose Grammar Tip or Cheer for your reply.' })
    }
    if (!await WritingSubmission.exists({ _id: request.params.id, isPublic: true })) {
      return response.status(404).json({ success: false, error: 'Community post was not found.' })
    }
    const comment = await WritingComment.create({
      submissionId: request.params.id,
      userId: request.userId,
      content: content.trim(),
      kind,
    })
    await comment.populate('userId', 'name')
    return response.status(201).json({
      success: true,
      comment: {
        id: comment._id,
        author: comment.userId.name,
        content: comment.content,
        kind: comment.kind,
        createdAt: comment.createdAt,
        isMine: true,
      },
    })
  } catch (error) {
    return next(error)
  }
})

router.delete('/posts/:postId/comments/:commentId', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.postId) || !mongoose.isValidObjectId(request.params.commentId)) {
      return response.status(400).json({ success: false, error: 'Choose a valid reply.' })
    }
    const comment = await WritingComment.findOneAndDelete({
      _id: request.params.commentId,
      submissionId: request.params.postId,
      userId: request.userId,
    })
    if (!comment) return response.status(404).json({ success: false, error: 'Reply was not found or is not yours to delete.' })
    return response.json({ success: true })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
