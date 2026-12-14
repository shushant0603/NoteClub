const mongoose = require('mongoose')

const topicSuggestionSchema = new mongoose.Schema({
  dayKey: { type: String, required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, minlength: 4, maxlength: 120 },
  description: { type: String, required: true, trim: true, minlength: 15, maxlength: 500 },
  upvotedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true })

topicSuggestionSchema.index({ dayKey: 1, createdAt: -1 })

module.exports = mongoose.model('TopicSuggestion', topicSuggestionSchema)
