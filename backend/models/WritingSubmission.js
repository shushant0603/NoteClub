const mongoose = require('mongoose')

const correctionSchema = new mongoose.Schema({
  original: { type: String, required: true },
  suggestion: { type: String, required: true },
  explanation: { type: String, required: true },
}, { _id: false })

const vocabularySuggestionSchema = new mongoose.Schema({
  original: { type: String, required: true },
  improved: { type: String, required: true },
  reason: { type: String, required: true },
}, { _id: false })

const analysisSchema = new mongoose.Schema({
  score: { type: Number, required: true, min: 0, max: 100 },
  criteria: {
    grammar: { type: Number, required: true, min: 0, max: 25 },
    clarity: { type: Number, required: true, min: 0, max: 25 },
    naturalPhrasing: { type: Number, required: true, min: 0, max: 25 },
    organization: { type: Number, required: true, min: 0, max: 25 },
  },
  feedback: { type: String, required: true, maxlength: 1200 },
  suggestedRewrite: { type: String, required: true, maxlength: 10000 },
  strengths: { type: [String], default: [] },
  corrections: { type: [correctionSchema], default: [] },
  vocabularySuggestions: { type: [vocabularySuggestionSchema], default: [] },
}, { _id: false })

const writingSubmissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  category: {
    type: String,
    required: true,
    enum: ['today', 'journal', 'email', 'opinion', 'story', 'freewrite', 'essay', 'exam', 'general'],
  },
  title: { type: String, trim: true, maxlength: 120, default: '' },
  topic: { type: String, trim: true, maxlength: 2200, default: '' },
  dailyTopicKey: { type: String, trim: true, maxlength: 48, default: '', index: true },
  content: { type: String, required: true, maxlength: 10000 },
  analysis: { type: analysisSchema, required: true },
  isPublic: { type: Boolean, default: false, index: true },
  likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  savedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true })

writingSubmissionSchema.index({ userId: 1, createdAt: -1 })

module.exports = mongoose.model('WritingSubmission', writingSubmissionSchema)
