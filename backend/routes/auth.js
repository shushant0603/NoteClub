const bcrypt = require('bcryptjs')
const express = require('express')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const authenticate = require('../middleware/authenticate')

const router = express.Router()
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function publicUser(user) {
  return { id: user._id.toString(), name: user.name, email: user.email }
}

function createToken(userId) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: userId.toString(),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })
}

router.post('/register', async (request, response, next) => {
  try {
    const { name, email, password } = request.body || {}
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      return response.status(400).json({ success: false, error: 'Enter a name between 2 and 80 characters.' })
    }
    if (typeof email !== 'string' || email.length > 254 || !emailPattern.test(email.trim())) {
      return response.status(400).json({ success: false, error: 'Enter a valid email address.' })
    }
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      return response.status(400).json({ success: false, error: 'Password must be at least 8 characters and no more than 72 bytes.' })
    }

    const normalizedEmail = email.trim().toLowerCase()
    if (await User.exists({ email: normalizedEmail })) {
      return response.status(409).json({ success: false, error: 'An account with this email already exists.' })
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
    })
    return response.status(201).json({
      success: true,
      token: createToken(user._id),
      user: publicUser(user),
    })
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ success: false, error: 'An account with this email already exists.' })
    }
    return next(error)
  }
})

router.post('/login', async (request, response, next) => {
  try {
    const { email, password } = request.body || {}
    if (typeof email !== 'string' || typeof password !== 'string') {
      return response.status(400).json({ success: false, error: 'Enter your email and password.' })
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({ success: false, error: 'Email or password is incorrect.' })
    }

    return response.json({
      success: true,
      token: createToken(user._id),
      user: publicUser(user),
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/me', authenticate, async (request, response, next) => {
  try {
    const user = await User.findById(request.userId).select('name email')
    if (!user) return response.status(401).json({ success: false, error: 'Your account could not be found. Please sign in again.' })
    return response.json({ success: true, user: publicUser(user) })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
