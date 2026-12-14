import { useState } from 'react'
import { ArrowRight, BookOpen, LoaderCircle, LockKeyhole, Sparkles } from 'lucide-react'
import { loginAccount, registerAccount } from '../services/api.js'
import './AuthScreen.css'

function AuthScreen({ onAuthenticated }) {
  const [isRegistering, setIsRegistering] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      const credentials = { email: email.trim(), password }
      const result = isRegistering
        ? await registerAccount({ ...credentials, name: name.trim() })
        : await loginAccount(credentials)
      onAuthenticated(result)
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'We could not connect to your account. Check that the API is running and try again.')
    } finally {
      setLoading(false)
    }
  }

  const toggleMode = () => {
    setIsRegistering((current) => !current)
    setError('')
  }

  return (
    <main className="auth-page content-width">
      <section className="auth-intro">
        <span className="auth-kicker"><Sparkles size={14} /> YOUR PERSONAL ENGLISH COACH</span>
        <h1>Write a little.<br /><span>Grow every day.</span></h1>
        <p>Practice essays, emails, stories, or anything on your mind. Get a clear score, helpful corrections, and better word choices.</p>
        <div className="auth-benefits">
          <div><BookOpen size={17} /><span><strong>Practice your way</strong><small>Choose a format or write about any topic.</small></span></div>
          <div><LockKeyhole size={17} /><span><strong>Your progress, saved</strong><small>Come back to your writing by day.</small></span></div>
        </div>
      </section>

      <section className="auth-card" aria-labelledby="auth-title">
        <span className="auth-card-mark"><BookOpen size={19} /></span>
        <span className="auth-eyebrow">{isRegistering ? 'START YOUR JOURNEY' : 'WELCOME BACK'}</span>
        <h2 id="auth-title">{isRegistering ? 'Create your account' : 'Sign in to continue'}</h2>
        <p className="auth-subtitle">{isRegistering ? 'Your daily writing practice starts here.' : 'Pick up where your English practice left off.'}</p>

        <form className="auth-form" onSubmit={submit}>
          {isRegistering && (
            <label>
              Your name
              <input autoComplete="name" maxLength={80} required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Alex" />
            </label>
          )}
          <label>
            Email address
            <input autoComplete="email" type="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
          </label>
          <label>
            Password
            <input autoComplete={isRegistering ? 'new-password' : 'current-password'} type="password" minLength={8} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegistering ? 'At least 8 characters' : 'Your password'} />
          </label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? <LoaderCircle size={16} className="auth-spinner" /> : <>{isRegistering ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></>}
          </button>
        </form>

        <p className="auth-switch">
          {isRegistering ? 'Already have an account?' : 'New to English Coach?'}
          <button type="button" onClick={toggleMode}>{isRegistering ? 'Sign in' : 'Create an account'}</button>
        </p>
      </section>
    </main>
  )
}

export default AuthScreen
