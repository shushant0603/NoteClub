const mongoose = require('mongoose')

const voteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  optionIndex: { type: Number, required: true, min: 0, max: 1 },
}, { _id: false })

const grammarPollSchema = new mongoose.Schema({
  dayKey: { type: String, required: true, unique: true },
  question: { type: String, required: true },
  options: { type: [String], required: true, validate: (options) => options.length === 2 },
  correctIndex: { type: Number, required: true, min: 0, max: 1 },
  explanation: { type: String, required: true },
  votes: { type: [voteSchema], default: [] },
}, { timestamps: true })

module.exports = mongoose.model('GrammarPoll', grammarPollSchema)
