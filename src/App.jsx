import { useEffect, useState } from 'react'
import {
  api,
  decodeTokenUserId,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from './api'
import AuthView from './components/AuthView'
import PostsPanel from './components/PostsPanel'
import VectorsPanel from './components/VectorsPanel'
import DocumentsPanel from './components/DocumentsPanel'
import AdvancedRagPanel from './components/AdvancedRagPanel'

const TABS = [
  { id: 'posts', label: 'Posts & Votes' },
  { id: 'vectors', label: 'Vector Projects' },
  { id: 'documents', label: 'Documents & RAG' },
  { id: 'adv_rag', label: 'Advanced RAG & Eval' },
]

export default function App() {
  const [token, setToken] = useState(getStoredToken)
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('posts')
  const [health, setHealth] = useState('checking...')

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setStoredToken('')
      setToken('')
      setUser(null)
    })
  }, [])

  useEffect(() => {
    api
      .checkHealth()
      .then(() => setHealth('ok'))
      .catch(() => setHealth('unreachable'))
  }, [])

  useEffect(() => {
    if (!token) {
      setUser(null)
      return
    }
    const uid = decodeTokenUserId(token)
    if (!uid) return
    api
      .getUser(uid)
      .then((u) => setUser(u))
      .catch(() => {})
  }, [token])

  function handleAuthSuccess(newToken) {
    setStoredToken(newToken)
    setToken(newToken)
  }

  function handleLogout() {
    setStoredToken('')
    setToken('')
    setUser(null)
  }

  if (!token) {
    return <AuthView onAuthSuccess={handleAuthSuccess} healthStatus={health} />
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span>FastAPI Workspace</span>
            <span className="status-tag">API: {health}</span>
          </div>
          <div className="topbar-actions">
            {user && (
              <span className="meta">
                {user.email} (#{user.id})
              </span>
            )}
            <button type="button" className="btn btn-sm" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <nav className="nav-tabs" aria-label="Primary">
        <div className="nav-tabs-inner">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="main-content">
        {activeTab === 'posts' && <PostsPanel />}
        {activeTab === 'vectors' && <VectorsPanel />}
        {activeTab === 'documents' && <DocumentsPanel />}
        {activeTab === 'adv_rag' && <AdvancedRagPanel />}
      </main>
    </div>
  )
}
