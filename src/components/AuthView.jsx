import { useState } from 'react'
import { api, getApiBase, setApiBase } from '../api'

export default function AuthView({ onAuthSuccess, healthStatus }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [apiUrl, setApiUrl] = useState(getApiBase())
  const [showSettings, setShowSettings] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    try {
      if (mode === 'register') {
        await api.registerUser(email.trim(), password)
        setNotice('Account created. Signing in...')
      }
      const res = await api.loginUser(email.trim(), password)
      onAuthSuccess(res.access_token)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleSaveApi(e) {
    e.preventDefault()
    const saved = setApiBase(apiUrl)
    setApiUrl(saved)
    setNotice(`API base updated to ${saved}`)
  }

  return (
    <div className="auth-container">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h1 className="panel-title">FastAPI Workspace</h1>
            <p className="panel-subtitle">
              Backend: {healthStatus === 'ok' ? 'Connected' : healthStatus}
            </p>
          </div>
          <div className="segmented">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => {
                setMode('login')
                setError('')
                setNotice('')
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => {
                setMode('register')
                setError('')
                setNotice('')
              }}
            >
              Register
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {notice && <div className="alert">{notice}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
            />
          </div>
          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              className="input"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setShowSettings((v) => !v)}
            >
              {showSettings ? 'Hide API URL' : 'API URL'}
            </button>
          </div>
        </form>

        {showSettings && (
          <form onSubmit={handleSaveApi} style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <div className="field">
              <label htmlFor="api-base-input">API Base URL</label>
              <div className="row">
                <input
                  id="api-base-input"
                  className="input"
                  style={{ flex: 1 }}
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="/api or http://127.0.0.1:8000"
                />
                <button className="btn btn-sm" type="submit">
                  Save
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
