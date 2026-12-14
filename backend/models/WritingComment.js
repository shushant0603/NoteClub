const mongoose = require('mongoose')

const writingCommentSchema = new mongoose.Schema({
  submissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'WritingSubmission', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
  kind: { type: String, required: true, enum: ['grammar_tip', 'cheer'], default: 'cheer' },
}, { timestamps: true })

writingCommentSchema.index({ submissionId: 1, createdAt: 1 })

module.exports = mongoose.model('WritingComment', writingCommentSchema)
