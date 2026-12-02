import { useEffect, useState } from 'react'
import { api } from '../api'

const EMPTY_FORM = { title: '', content: '', published: true }

export default function PostsPanel() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(20)
  const [skip, setSkip] = useState(0)

  const [lookupId, setLookupId] = useState('')
  const [inspectedPost, setInspectedPost] = useState(null)

  async function loadPosts(nextSkip = skip, nextSearch = search, nextLimit = limit) {
    setLoading(true)
    setError('')
    try {
      const data = await api.listPosts({ limit: nextLimit, skip: nextSkip, search: nextSearch })
      setPosts(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPosts(0, '', 20)
  }, [])

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (editingId !== null) {
        await api.updatePost(editingId, form)
        setNotice(`Updated post #${editingId}`)
        setEditingId(null)
      } else {
        const created = await api.createPost(form)
        setNotice(`Created post #${created.id}`)
      }
      setForm(EMPTY_FORM)
      await loadPosts(skip, search, limit)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  function startEdit(item) {
    const p = item.Post
    setEditingId(p.id)
    setForm({ title: p.title, content: p.content, published: p.published })
    setNotice('')
    setError('')
  }

  async function handleDelete(id) {
    if (!window.confirm(`Delete post #${id}?`)) return
    setError('')
    setNotice('')
    try {
      await api.deletePost(id)
      if (editingId === id) {
        setEditingId(null)
        setForm(EMPTY_FORM)
      }
      if (inspectedPost?.Post?.id === id) {
        setInspectedPost(null)
      }
      setNotice(`Deleted post #${id}`)
      await loadPosts(skip, search, limit)
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleVote(postId, dir) {
    setError('')
    setNotice('')
    try {
      const res = await api.votePost(postId, dir)
      setNotice(res?.message || 'Vote updated')
      await loadPosts(skip, search, limit)
      if (inspectedPost?.Post?.id === postId) {
        const refreshed = await api.getPost(postId)
        setInspectedPost(refreshed)
      }
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleLookup(e) {
    e.preventDefault()
    if (!lookupId.trim()) return
    setError('')
    try {
      const data = await api.getPost(Number(lookupId))
      setInspectedPost(data)
    } catch (err) {
      setInspectedPost(null)
      setError(err.message)
    }
  }

  function handleSearchSubmit(e) {
    e.preventDefault()
    setSkip(0)
    loadPosts(0, search, limit)
  }

  return (
    <div className="grid-2">
      <div>
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              {editingId !== null ? `Edit Post #${editingId}` : 'New Post'}
            </h2>
            {editingId !== null && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setEditingId(null)
                  setForm(EMPTY_FORM)
                }}
              >
                Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSave}>
            <div className="field">
              <label htmlFor="post-title">Title</label>
              <input
                id="post-title"
                className="input"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Post title"
              />
            </div>
            <div className="field">
              <label htmlFor="post-content">Content</label>
              <textarea
                id="post-content"
                className="textarea"
                required
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Write post content..."
              />
            </div>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              Published
            </label>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId !== null ? 'Update Post' : 'Create Post'}
            </button>
          </form>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Get Post by ID</h2>
          </div>
          <form onSubmit={handleLookup} className="row">
            <input
              className="input"
              style={{ flex: 1 }}
              type="number"
              min="1"
              placeholder="Post ID"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
            />
            <button className="btn" type="submit">
              Fetch
            </button>
          </form>
          {inspectedPost && (
            <div className="item-card" style={{ marginTop: 12 }}>
              <div className="item-top">
                <strong>#{inspectedPost.Post.id} {inspectedPost.Post.title}</strong>
                <span className="meta">votes: {inspectedPost.votes}</span>
              </div>
              <p className="pre-wrap">{inspectedPost.Post.content}</p>
              <div className="meta" style={{ marginTop: 8 }}>
                owner: {inspectedPost.Post.owner?.email} | published: {String(inspectedPost.Post.published)}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Your Posts</h2>
            <p className="panel-subtitle">Search content, paginate, edit, delete, and vote</p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => loadPosts(skip, search, limit)}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {notice && <div className="alert">{notice}</div>}

        <form onSubmit={handleSearchSubmit} className="row" style={{ marginBottom: 14 }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 180 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by post content..."
          />
          <select
            className="select"
            style={{ width: 96 }}
            value={limit}
            onChange={(e) => {
              const nextLimit = Number(e.target.value)
              setLimit(nextLimit)
              setSkip(0)
              loadPosts(0, search, nextLimit)
            }}
          >
            <option value={10}>10 / pg</option>
            <option value={20}>20 / pg</option>
            <option value={50}>50 / pg</option>
          </select>
          <button className="btn" type="submit" disabled={loading}>
            Filter
          </button>
        </form>

        {loading ? (
          <p className="muted">Loading posts...</p>
        ) : posts.length === 0 ? (
          <div className="empty-state">No posts found.</div>
        ) : (
          <div className="list">
            {posts.map((item) => {
              const p = item.Post
              return (
                <div className="item-card" key={p.id}>
                  <div className="item-top">
                    <div>
                      <h3 className="item-title">{p.title}</h3>
                      <div className="meta">
                        #{p.id} · {p.published ? 'published' : 'draft'} · votes: {item.votes}
                      </div>
                    </div>
                    <div className="row">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleVote(p.id, 1)}
                      >
                        Upvote
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleVote(p.id, 0)}
                      >
                        Unvote
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => startEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDelete(p.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <p className="pre-wrap">{p.content}</p>
                </div>
              )
            })}
          </div>
        )}

        <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
          <span className="meta">offset: {skip}</span>
          <div className="row">
            <button
              type="button"
              className="btn btn-sm"
              disabled={skip === 0 || loading}
              onClick={() => {
                const next = Math.max(0, skip - limit)
                setSkip(next)
                loadPosts(next, search, limit)
              }}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={posts.length < limit || loading}
              onClick={() => {
                const next = skip + limit
                setSkip(next)
                loadPosts(next, search, limit)
              }}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
