const jwt = require('jsonwebtoken')

function authenticate(request, response, next) {
  const authorization = request.get('authorization') || ''
  const [scheme, token] = authorization.split(' ')
  if (scheme !== 'Bearer' || !token) {
    return response.status(401).json({ success: false, error: 'Sign in to continue.' })
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
      return response.status(401).json({ success: false, error: 'Your session is invalid. Please sign in again.' })
    }
    request.userId = payload.sub
    return next()
  } catch {
    return response.status(401).json({ success: false, error: 'Your session has expired. Please sign in again.' })
  }
}

module.exports = authenticate
