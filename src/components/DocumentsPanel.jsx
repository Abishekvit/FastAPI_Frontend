import { useEffect, useState } from 'react'
import { api } from '../api'

export default function DocumentsPanel() {
  const [documents, setDocuments] = useState([])
  const [loadingDocs, setLoadingDocs] = useState(false)

  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)

  const [mode, setMode] = useState('rag')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(5)
  const [running, setRunning] = useState(false)
  const [ragResponse, setRagResponse] = useState(null)
  const [searchChunks, setSearchChunks] = useState(null)

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadDocuments() {
    setLoadingDocs(true)
    setError('')
    try {
      const data = await api.listDocuments()
      setDocuments(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingDocs(false)
    }
  }

  useEffect(() => {
    loadDocuments()
  }, [])

  async function handleUpload(e) {
    e.preventDefault()
    if (!file) return
    setUploading(true)
    setError('')
    setNotice('')
    setUploadResult(null)
    try {
      const res = await api.uploadDocument(file, '/documents/')
      setUploadResult(res)
      setNotice(`Uploaded document #${res.document_id} (${res.chunks.length} chunks)`)
      setFile(null)
      e.target.reset()
      await loadDocuments()
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Delete document #${id} and all its chunks?`)) return
    setError('')
    setNotice('')
    try {
      await api.deleteDocument(id)
      setNotice(`Deleted document #${id}`)
      setDocuments((prev) => prev.filter((d) => d.id !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleQuery(e) {
    e.preventDefault()
    if (!query.trim()) return
    setRunning(true)
    setError('')
    setRagResponse(null)
    setSearchChunks(null)
    try {
      if (mode === 'rag') {
        const res = await api.askSimpleRag(query.trim(), limit)
        setRagResponse(res)
      } else {
        const res = await api.searchDocuments(query.trim(), limit)
        setSearchChunks(res || [])
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="grid-2">
      <div>
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Upload PDF (Standard Chunking)</h2>
              <p className="panel-subtitle">800-char recursive chunks + OCR fallback + pgvector</p>
            </div>
          </div>

          <form onSubmit={handleUpload}>
            <div className="field">
              <label htmlFor="doc-file">PDF File</label>
              <input
                id="doc-file"
                className="input"
                type="file"
                accept=".pdf,application/pdf"
                required
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={uploading || !file}>
              {uploading ? 'Processing & Embedding...' : 'Upload PDF'}
            </button>
          </form>

          {uploadResult && (
            <div style={{ marginTop: 14 }}>
              <div className="meta" style={{ marginBottom: 6 }}>
                Document #{uploadResult.document_id} · {uploadResult.chunks.length} chunks created
              </div>
              <div className="list" style={{ maxHeight: 220, overflowY: 'auto' }}>
                {uploadResult.chunks.slice(0, 5).map((c) => (
                  <div className="item-card" key={c.id}>
                    <div className="meta">chunk #{c.id} · page {c.page ?? '-'}</div>
                    <p className="pre-wrap">{c.content.slice(0, 180)}...</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Uploaded Documents ({documents.length})</h2>
            <button type="button" className="btn btn-sm" onClick={loadDocuments} disabled={loadingDocs}>
              Refresh
            </button>
          </div>
          {loadingDocs ? (
            <p className="muted">Loading documents...</p>
          ) : documents.length === 0 ? (
            <div className="empty-state">No documents uploaded yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Filename</th>
                    <th>Chunks</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((d) => (
                    <tr key={d.id}>
                      <td className="mono">{d.id}</td>
                      <td>{d.filename}</td>
                      <td className="mono">{d.chunk_count}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(d.id)}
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

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Document Search & Simple RAG</h2>
            <p className="panel-subtitle">RRF + IDF hybrid search or window-expanded Gemini RAG</p>
          </div>
          <div className="segmented">
            <button
              type="button"
              className={mode === 'rag' ? 'active' : ''}
              onClick={() => setMode('rag')}
            >
              RAG Answer
            </button>
            <button
              type="button"
              className={mode === 'search' ? 'active' : ''}
              onClick={() => setMode('search')}
            >
              Chunk Search
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {notice && <div className="alert">{notice}</div>}

        <form onSubmit={handleQuery} className="row" style={{ marginBottom: 16 }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 200 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask a question or search document chunks..."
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
            title="Top chunks limit"
          />
          <button className="btn btn-primary" type="submit" disabled={running}>
            {running ? 'Running...' : mode === 'rag' ? 'Ask RAG' : 'Search'}
          </button>
        </form>

        {ragResponse && (
          <div>
            <div className="answer-box">
              <div className="meta" style={{ marginBottom: 6 }}>Generated Answer (/documents/rag)</div>
              <div className="pre-wrap">{ragResponse.answer}</div>
            </div>
            <div className="meta" style={{ marginBottom: 8 }}>
              Context Chunks ({ragResponse.chunks.length})
            </div>
            <div className="list">
              {ragResponse.chunks.map((c) => (
                <div className="item-card" key={c.id}>
                  <div className="meta">
                    chunk #{c.id} · doc #{c.document_id} · page {c.page ?? '-'}
                  </div>
                  <p className="pre-wrap">{c.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {searchChunks && (
          <div>
            <div className="meta" style={{ marginBottom: 8 }}>
              {searchChunks.length} matching chunk(s) (/documents/search)
            </div>
            {searchChunks.length === 0 ? (
              <div className="empty-state">No chunks matched your query.</div>
            ) : (
              <div className="list">
                {searchChunks.map((c) => (
                  <div className="item-card" key={c.id}>
                    <div className="meta">
                      chunk #{c.id} · doc #{c.document_id} · page {c.page ?? '-'}
                    </div>
                    <p className="pre-wrap">{c.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!ragResponse && !searchChunks && !running && (
          <div className="empty-state">
            Upload a PDF and submit a query to inspect retrieved chunks or RAG answers.
          </div>
        )}
      </div>
    </div>
  )
}
