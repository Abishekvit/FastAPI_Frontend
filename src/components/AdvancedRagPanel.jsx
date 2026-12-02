import { useEffect, useState } from 'react'
import { api } from '../api'

export default function AdvancedRagPanel() {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)

  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(5)
  const [running, setRunning] = useState(false)
  const [ragResponse, setRagResponse] = useState(null)

  const [evals, setEvals] = useState([])
  const [loadingEvals, setLoadingEvals] = useState(false)
  const [selectedEval, setSelectedEval] = useState(null)

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadEvals() {
    setLoadingEvals(true)
    try {
      const data = await api.listEvaluations(20)
      setEvals(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingEvals(false)
    }
  }

  useEffect(() => {
    loadEvals()
  }, [])

  async function handleUpload(e) {
    e.preventDefault()
    if (!file) return
    setUploading(true)
    setError('')
    setNotice('')
    setUploadResult(null)
    try {
      const res = await api.uploadDocument(file, '/adv_rag/')
      setUploadResult(res)
      setNotice(`Sentence-indexed document #${res.document_id} (${res.chunks.length} sentences)`)
      setFile(null)
      e.target.reset()
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleQuery(e) {
    e.preventDefault()
    if (!query.trim()) return
    setRunning(true)
    setError('')
    setNotice('')
    setRagResponse(null)
    try {
      const res = await api.askAdvancedRag(query.trim(), limit)
      setRagResponse(res)
      await loadEvals()
    } catch (err) {
      setError(err.message)
    } finally {
      setRunning(false)
    }
  }

  function fmtScore(val) {
    return val === null || val === undefined ? '-' : val.toFixed(2)
  }

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert">{notice}</div>}

      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Upload PDF (Sentence Index)</h2>
              <p className="panel-subtitle">Sentence-level splitting via /adv_rag/</p>
            </div>
          </div>

          <form onSubmit={handleUpload}>
            <div className="field">
              <label htmlFor="adv-file">PDF File</label>
              <input
                id="adv-file"
                className="input"
                type="file"
                accept=".pdf,application/pdf"
                required
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={uploading || !file}>
              {uploading ? 'Indexing Sentences...' : 'Upload for Sentence RAG'}
            </button>
          </form>

          {uploadResult && (
            <div style={{ marginTop: 14 }}>
              <div className="meta" style={{ marginBottom: 6 }}>
                Document #{uploadResult.document_id} · {uploadResult.chunks.length} sentence chunks
              </div>
              <div className="list" style={{ maxHeight: 220, overflowY: 'auto' }}>
                {uploadResult.chunks.slice(0, 6).map((c) => (
                  <div className="item-card" key={c.id}>
                    <div className="meta">sentence #{c.id} · page {c.page ?? '-'}</div>
                    <p className="pre-wrap">{c.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Sentence-Window RAG + Rerank</h2>
              <p className="panel-subtitle">
                Query rewrite → Hybrid RRF → CrossEncoder rerank → Window merge → TruLens triad
              </p>
            </div>
          </div>

          <form onSubmit={handleQuery} className="row" style={{ marginBottom: 16 }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: 200 }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a question over sentence-indexed documents..."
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
              title="Top anchors limit"
            />
            <button className="btn btn-primary" type="submit" disabled={running}>
              {running ? 'Evaluating...' : 'Ask & Evaluate'}
            </button>
          </form>

          {ragResponse ? (
            <div>
              <div className="answer-box">
                <div className="meta" style={{ marginBottom: 6 }}>Answer (/adv_rag/rag)</div>
                <div className="pre-wrap">{ragResponse.answer}</div>
              </div>
              <div className="meta" style={{ marginBottom: 8 }}>
                Merged Sentence Windows ({ragResponse.chunks.length})
              </div>
              <div className="list">
                {ragResponse.chunks.map((c, idx) => (
                  <div className="item-card" key={`${c.id}-${idx}`}>
                    <div className="meta">
                      anchor #{c.id} · doc #{c.document_id} · page {c.page ?? '-'}
                    </div>
                    <p className="pre-wrap">{c.content}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : !running ? (
            <div className="empty-state">
              Run a query to execute Sentence-Window RAG and log TruLens triad metrics.
            </div>
          ) : null}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">TruLens Triad Evaluations ({evals.length})</h2>
            <p className="panel-subtitle">
              Groundedness, Context Relevance, Answer Relevance from trulens.sqlite
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={loadEvals} disabled={loadingEvals}>
            Refresh
          </button>
        </div>

        {loadingEvals ? (
          <p className="muted">Loading evaluations...</p>
        ) : evals.length === 0 ? (
          <div className="empty-state">No TruLens evaluation records found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Query</th>
                  <th>Grounded</th>
                  <th>Context Rel</th>
                  <th>Answer Rel</th>
                  <th>Latency</th>
                  <th>Tokens</th>
                  <th>Cost</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {evals.map((ev) => (
                  <tr key={ev.record_id}>
                    <td className="mono">{ev.app_version || '-'}</td>
                    <td>{ev.query}</td>
                    <td className="mono">{fmtScore(ev.groundedness)}</td>
                    <td className="mono">{fmtScore(ev.context_relevance)}</td>
                    <td className="mono">{fmtScore(ev.answer_relevance)}</td>
                    <td className="mono">{ev.latency != null ? `${ev.latency.toFixed(2)}s` : '-'}</td>
                    <td className="mono">{ev.total_tokens ?? '-'}</td>
                    <td className="mono">{ev.total_cost != null ? `$${ev.total_cost.toFixed(4)}` : '-'}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() =>
                          setSelectedEval(selectedEval?.record_id === ev.record_id ? null : ev)
                        }
                      >
                        {selectedEval?.record_id === ev.record_id ? 'Hide' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedEval && (
          <div className="answer-box" style={{ marginTop: 14, marginBottom: 0 }}>
            <div className="meta" style={{ marginBottom: 6 }}>
              Record {selectedEval.record_id} · {selectedEval.timestamp}
            </div>
            <div><strong>Query:</strong> {selectedEval.query}</div>
            <div className="pre-wrap" style={{ marginTop: 8 }}>
              <strong>Answer:</strong>{'\n'}{selectedEval.answer}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
