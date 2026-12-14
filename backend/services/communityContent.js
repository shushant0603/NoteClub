const topicCatalog = [
  {
    slug: 'turning-point',
    title: 'A moment that changed your mind',
    description: 'Tell us about an experience that made you see a person, place, or idea differently.',
    vocabulary: ['in hindsight', 'turning point', 'resilient'],
  },
  {
    slug: 'small-kindness',
    title: 'A small kindness you still remember',
    description: 'Write about a simple gesture that stayed with you longer than you expected.',
    vocabulary: ['thoughtful', 'unassuming', 'uplifted'],
  },
  {
    slug: 'comfort-place',
    title: 'A place that feels like a deep breath',
    description: 'Describe somewhere you go to feel calm, and what makes it special.',
    vocabulary: ['tucked away', 'familiar', 'peaceful'],
  },
  {
    slug: 'future-self',
    title: 'A note to your future self',
    description: 'Write a short note to yourself one year from now. What do you hope you remember?',
    vocabulary: ['looking back', 'determined', 'possibility'],
  },
  {
    slug: 'everyday-tech',
    title: 'One thing technology made easier',
    description: 'Share a small everyday task that technology improved, and one trade-off it brought.',
    vocabulary: ['convenient', 'unintended', 'reliable'],
  },
  {
    slug: 'celebration',
    title: 'A celebration you would relive',
    description: 'Bring one joyful celebration to life with the sounds, people, and details you remember.',
    vocabulary: ['vibrant', 'cherished', 'gathered'],
  },
  {
    slug: 'learning-curve',
    title: 'Something difficult that became easier',
    description: 'Describe a skill or habit that once felt hard and what helped you keep going.',
    vocabulary: ['persistence', 'stumble', 'gradually'],
  },
]

const pollCatalog = [
  {
    question: 'Which sentence is grammatically correct?',
    options: ['I look forward to meet you.', 'I look forward to meeting you.'],
    correctIndex: 1,
    explanation: 'After “look forward to,” use a noun or a verb ending in -ing. Here, “to” is a preposition.',
  },
  {
    question: 'Choose the natural phrase:',
    options: ['She is good in explaining ideas.', 'She is good at explaining ideas.'],
    correctIndex: 1,
    explanation: 'We say “good at” before a noun or a verb ending in -ing.',
  },
  {
    question: 'Which sentence uses the article correctly?',
    options: ['He gave me an useful tip.', 'He gave me a useful tip.'],
    correctIndex: 1,
    explanation: '“Useful” begins with a /y/ consonant sound, so use “a,” not “an.”',
  },
]

function isValidDayKey(dayKey) {
  if (typeof dayKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) return false
  const date = new Date(`${dayKey}T12:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dayKey
}

function topicForDay(dayKey) {
  if (!isValidDayKey(dayKey)) throw new Error('A valid calendar date is required.')
  const [year, month, day] = dayKey.split('-').map(Number)
  const dayNumber = Math.floor(Date.UTC(year, month - 1, day) / 86400000)
  const topic = topicCatalog[((dayNumber % topicCatalog.length) + topicCatalog.length) % topicCatalog.length]
  return { ...topic, dayKey, topicKey: `${dayKey}-${topic.slug}` }
}

function topicArchive(dayKey, days = 14) {
  if (!isValidDayKey(dayKey)) throw new Error('A valid calendar date is required.')
  const anchor = new Date(`${dayKey}T12:00:00.000Z`)
  return Array.from({ length: days }, (_, offset) => {
    const date = new Date(anchor)
    date.setUTCDate(anchor.getUTCDate() - offset)
    return topicForDay(date.toISOString().slice(0, 10))
  })
}

function pollForDay(dayKey) {
  if (!isValidDayKey(dayKey)) throw new Error('A valid calendar date is required.')
  const [year, month, day] = dayKey.split('-').map(Number)
  const dayNumber = Math.floor(Date.UTC(year, month - 1, day) / 86400000)
  const poll = pollCatalog[((dayNumber % pollCatalog.length) + pollCatalog.length) % pollCatalog.length]
  return { ...poll, dayKey }
}

module.exports = { isValidDayKey, pollForDay, topicArchive, topicForDay }
