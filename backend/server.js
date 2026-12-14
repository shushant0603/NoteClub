require('dotenv').config()

const cors = require('cors')
const express = require('express')
const mongoose = require('mongoose')
const authRouter = require('./routes/auth')
const communityRouter = require('./routes/community')
const writingRouter = require('./routes/writing')

const app = express()
const port = Number(process.env.PORT) || 3001
const mongoUri = process.env.MONGODB_URI
const jwtSecret = process.env.JWT_SECRET
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.disable('x-powered-by')
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('Origin is not allowed by CORS'))
  },
}))
app.use(express.json({ limit: '64kb' }))

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', database: 'connected' })
})

app.use('/api/auth', authRouter)
app.use('/api/writing', writingRouter)
app.use('/api/community', communityRouter)

app.use((error, _request, response, _next) => {
  if (error.message === 'Origin is not allowed by CORS') {
    return response.status(403).json({ success: false, error: 'This origin is not allowed to use the API.' })
  }

  if (error.name === 'ValidationError') {
    return response.status(400).json({ success: false, error: error.message })
  }

  console.error('Request failed:', error.message)
  return response.status(error.status || 500).json({
    success: false,
    error: (error.status && error.status < 500) || error.expose
      ? error.message
      : 'The request could not be completed right now. Please try again later.',
  })
})

async function startServer() {
  if (!mongoUri) {
    console.error('MONGODB_URI is required. Set it in backend/.env before starting the API.')
    process.exitCode = 1
    return
  }
  if (!jwtSecret || jwtSecret.length < 32) {
    console.error('JWT_SECRET must be set to at least 32 characters in backend/.env.')
    process.exitCode = 1
    return
  }

  try {
    await mongoose.connect(mongoUri)
    app.listen(port, () => {
      console.log(`English Coach API listening on port ${port}`)
    })
  } catch (error) {
    console.error('MongoDB connection failed:', error.message)
    process.exitCode = 1
  }
}

startServer()
