const express = require('express')
const mongoose = require('mongoose')
const authenticate = require('../middleware/authenticate')
const WritingComment = require('../models/WritingComment')
const WritingSubmission = require('../models/WritingSubmission')
const { isValidDayKey, topicForDay } = require('../services/communityContent')
const { analyzeWriting } = require('../services/writingService')

const router = express.Router()
const categories = new Set(['today', 'journal', 'email', 'opinion', 'story', 'freewrite', 'essay', 'exam', 'general'])

router.use(authenticate)

function validateDraft(body) {
  const { category, title = '', topic = '', content, dailyTopicKey = '' } = body || {}
  if (typeof category !== 'string' || !categories.has(category)) {
    return { error: 'Choose a valid writing practice type.' }
  }
  if (typeof title !== 'string' || title.trim().length > 120) {
    return { error: 'Title must be 120 characters or fewer.' }
  }
  if (typeof topic !== 'string' || topic.length > 2200) {
    return { error: 'Topic or instructions must be 2,200 characters or fewer.' }
  }
  if (typeof content !== 'string' || content.trim().length < 20 || content.length > 10000) {
    return { error: 'Writing must be between 20 and 10,000 characters.' }
  }
  if (category === 'today') {
    if (typeof dailyTopicKey !== 'string') return { error: 'Choose a valid daily topic.' }
    const [dayKey] = dailyTopicKey.match(/^\d{4}-\d{2}-\d{2}/) || []
    if (!dayKey || !isValidDayKey(dayKey) || topicForDay(dayKey).topicKey !== dailyTopicKey) {
      return { error: 'Choose a valid daily topic.' }
    }
  } else if (dailyTopicKey) {
    return { error: 'A daily topic can only be attached to a Today’s Topic entry.' }
  }

  return {
    draft: {
      category,
      title: title.trim(),
      topic: topic.trim(),
      content: content.trim(),
      dailyTopicKey,
    },
  }
}

async function createEntry(request, response, next, isPublic) {
  try {
    const validation = validateDraft(request.body)
    if (validation.error) return response.status(400).json({ success: false, error: validation.error })

    const { draft } = validation
    const analysis = await analyzeWriting(draft)
    const entry = await WritingSubmission.create({
      ...draft,
      userId: request.userId,
      analysis,
      isPublic,
    })
    return response.status(201).json({ success: true, entry })
  } catch (error) {
    return next(error)
  }
}

router.get('/', async (request, response, next) => {
  try {
    const entries = await WritingSubmission.find({ userId: request.userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .select('-likedBy -savedBy')
      .lean()
    return response.json({ success: true, entries })
  } catch (error) {
    return next(error)
  }
})

router.post('/analyze', async (request, response, next) => {
  return createEntry(request, response, next, false)
})

router.post('/publish', async (request, response, next) => {
  return createEntry(request, response, next, true)
})

router.patch('/:id/share', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ success: false, error: 'Choose a valid saved writing entry.' })
    }
    if (typeof request.body?.isPublic !== 'boolean') {
      return response.status(400).json({ success: false, error: 'Choose whether this writing should be public.' })
    }

    const entry = await WritingSubmission.findOneAndUpdate(
      { _id: request.params.id, userId: request.userId },
      { isPublic: request.body.isPublic },
      { new: true, runValidators: true },
    ).select('-likedBy -savedBy')
    if (!entry) return response.status(404).json({ success: false, error: 'Saved writing entry was not found.' })
    return response.json({ success: true, entry })
  } catch (error) {
    return next(error)
  }
})

router.get('/saved', async (request, response, next) => {
  try {
    const entries = await WritingSubmission.find({ isPublic: true, savedBy: request.userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .select('-likedBy -savedBy')
      .populate('userId', 'name')
      .lean()
    return response.json({ success: true, entries })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ success: false, error: 'Choose a valid saved writing entry.' })
    }
    const entry = await WritingSubmission.findOneAndDelete({
      _id: request.params.id,
      userId: request.userId,
    })
    if (!entry) return response.status(404).json({ success: false, error: 'Saved writing entry was not found.' })
    await WritingComment.deleteMany({ submissionId: entry._id })
    return response.json({ success: true })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
