import { useEffect, useState } from 'react'
import { api } from '../api'

export default function VectorsPanel() {
  const [projects, setProjects] = useState([])
  const [loadingList, setLoadingList] = useState(false)

  const [name, setName] = useState('')
  const [techStack, setTechStack] = useState('')
  const [description, setDescription] = useState('')
  const [creating, setCreating] = useState(false)

  const [mode, setMode] = useState('hybrid')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(5)
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState(null)

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadProjects() {
    setLoadingList(true)
    setError('')
    try {
      const data = await api.listProjects()
      setProjects(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingList(false)
    }
  }

  useEffect(() => {
    loadProjects()
  }, [])

  async function handleCreate(e) {
    e.preventDefault()
    setCreating(true)
    setError('')
    setNotice('')
    try {
      const created = await api.createProject({
        name: name.trim(),
        tech_stack: techStack.trim(),
        description: description.trim(),
      })
      setName('')
      setTechStack('')
      setDescription('')
      setNotice(`Stored and embedded project #${created.id}`)
      await loadProjects()
    } catch (err) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Delete project #${id}?`)) return
    setError('')
    setNotice('')
    try {
      await api.deleteProject(id)
      setNotice(`Deleted project #${id}`)
      setProjects((prev) => prev.filter((p) => p.id !== id))
      if (results) {
        setResults((prev) => prev.filter((p) => p.id !== id))
      }
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleSearch(e) {
    e.preventDefault()
    if (!query.trim()) return
    setSearching(true)
    setError('')
    try {
      const data = await api.searchProjects(mode, query.trim(), limit)
      setResults(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="grid-2">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Add Vector Project</h2>
            <p className="panel-subtitle">Generates 768-dim Gemini embedding + TSVector</p>
          </div>
        </div>

        <form onSubmit={handleCreate}>
          <div className="field">
            <label htmlFor="proj-name">Project Name</label>
            <input
              id="proj-name"
              className="input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. RAG Knowledge Engine"
            />
          </div>
          <div className="field">
            <label htmlFor="proj-stack">Tech Stack</label>
            <input
              id="proj-stack"
              className="input"
              required
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              placeholder="e.g. FastAPI, pgvector, React"
            />
          </div>
          <div className="field">
            <label htmlFor="proj-desc">Description</label>
            <textarea
              id="proj-desc"
              className="textarea"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the project architecture and purpose..."
            />
          </div>
          <button className="btn btn-primary" type="submit" disabled={creating}>
            {creating ? 'Embedding...' : 'Create & Embed'}
          </button>
        </form>
      </div>

      <div>
        {error && <div className="alert alert-error">{error}</div>}
        {notice && <div className="alert">{notice}</div>}

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Search Projects</h2>
              <p className="panel-subtitle">Vector cosine, full-text keyword, or RRF hybrid</p>
            </div>
            <div className="segmented">
              {[
                { id: 'search', label: 'Vector' },
                { id: 'keyword', label: 'Keyword' },
                { id: 'hybrid', label: 'Hybrid (RRF)' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={mode === m.id ? 'active' : ''}
                  onClick={() => setMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSearch} className="row" style={{ marginBottom: 14 }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: 200 }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects..."
              required
            />
            <input
              className="input"
              type="number"
              min="1"
              max="20"
              style={{ width: 72 }}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              title="Result limit"
            />
            <button className="btn btn-primary" type="submit" disabled={searching}>
              {searching ? 'Searching...' : 'Search'}
            </button>
            {results !== null && (
              <button
                type="button"
                className="btn"
                onClick={() => setResults(null)}
              >
                Clear
              </button>
            )}
          </form>

          {results !== null && (
            <div>
              <div className="meta" style={{ marginBottom: 8 }}>
                {results.length} result(s) via /vectors/{mode}
              </div>
              {results.length === 0 ? (
                <div className="empty-state">No matching projects.</div>
              ) : (
                <div className="list">
                  {results.map((p) => (
                    <div className="item-card" key={`res-${p.id}`}>
                      <div className="item-top">
                        <strong>#{p.id} {p.name}</strong>
                        <span className="meta">{p.tech_stack}</span>
                      </div>
                      <p className="pre-wrap">{p.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Stored Projects ({projects.length})</h2>
            <button type="button" className="btn btn-sm" onClick={loadProjects} disabled={loadingList}>
              Refresh
            </button>
          </div>
          {loadingList ? (
            <p className="muted">Loading projects...</p>
          ) : projects.length === 0 ? (
            <div className="empty-state">No projects stored yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Tech Stack</th>
                    <th>Description</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.id}>
                      <td className="mono">{p.id}</td>
                      <td><strong>{p.name}</strong></td>
                      <td className="mono">{p.tech_stack}</td>
                      <td>{p.description}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(p.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
