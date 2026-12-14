import { useEffect, useMemo, useState } from 'react'
import {
  BookOpen, Check, ChevronRight, Clock3, Copy, FileText, EyeOff, LoaderCircle,
  LockKeyhole, MessageSquareText, PenLine, Plus, Sparkles, Trash2,
} from 'lucide-react'
import { analyzeWriting, deleteWritingEntry, getWritingHistory, setWritingEntryVisibility } from '../services/api.js'
import './WritingCoach.css'

const practiceTypes = [
  { value: 'freewrite', label: 'Free write' },
  { value: 'journal', label: 'Journal' },
  { value: 'email', label: 'Email' },
  { value: 'opinion', label: 'Opinion' },
  { value: 'story', label: 'Story' },
  { value: 'essay', label: 'Essay' },
  { value: 'exam', label: 'Exam answer' },
]

const scoreCriteria = [
  ['grammar', 'Grammar'],
  ['clarity', 'Clarity'],
  ['naturalPhrasing', 'Natural phrasing'],
  ['organization', 'Organization'],
]

function dayLabel(date) {
  const parsedDate = new Date(date)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (parsedDate.toDateString() === today.toDateString()) return 'Today'
  if (parsedDate.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return parsedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
}

function WritingCoach({ onEntriesChanged }) {
  const [category, setCategory] = useState('freewrite')
  const [title, setTitle] = useState('')
  const [topic, setTopic] = useState('')
  const [content, setContent] = useState('')
  const [entries, setEntries] = useState([])
  const [activeEntry, setActiveEntry] = useState(null)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [reviewing, setReviewing] = useState(false)
  const [deletingId, setDeletingId] = useState('')
  const [makingPrivate, setMakingPrivate] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    getWritingHistory()
      .then((history) => {
        if (!active) return
        setEntries(history)
        onEntriesChanged(history)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error || 'Could not load your private writing history.')
      })
      .finally(() => { if (active) setLoadingHistory(false) })
    return () => { active = false }
  }, [onEntriesChanged])

  const groupedEntries = useMemo(() => {
    const groups = new Map()
    entries.forEach((entry) => {
      const label = dayLabel(entry.createdAt)
      groups.set(label, [...(groups.get(label) || []), entry])
    })
    return [...groups.entries()]
  }, [entries])

  const startNew = () => {
    setActiveEntry(null)
    setCategory('freewrite')
    setTitle('')
    setTopic('')
    setContent('')
    setError('')
    setNotice('')
  }

  const reviewWriting = async (event) => {
    event.preventDefault()
    if (reviewing) return
    if (content.trim().length < 20) {
      setError('Write at least 20 characters so your coach can give useful feedback.')
      return
    }
    setReviewing(true)
    setError('')
    setNotice('')
    try {
      const entry = await analyzeWriting({
        category,
        title: title.trim(),
        topic: topic.trim(),
        content: content.trim(),
      })
      setEntries((current) => [entry, ...current.filter((saved) => saved._id !== entry._id)])
      setActiveEntry(entry)
      onEntriesChanged()
      setNotice('Your review is saved privately in your writing history.')
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'We could not review your writing. Please try again.')
    } finally {
      setReviewing(false)
    }
  }

  const openEntry = (entry) => {
    setActiveEntry(entry)
    setCategory(entry.category)
    setTitle(entry.title || '')
    setTopic(entry.topic || '')
    setContent(entry.content)
    setError('')
    setNotice('')
  }

  const removeEntry = async (id) => {
    if (deletingId || !window.confirm('Delete this writing and its private AI feedback?')) return
    setDeletingId(id)
    setError('')
    try {
      await deleteWritingEntry(id)
      const updatedEntries = entries.filter((entry) => entry._id !== id)
      setEntries(updatedEntries)
      if (activeEntry?._id === id) setActiveEntry(null)
      onEntriesChanged(updatedEntries)
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not delete this saved entry.')
    } finally {
      setDeletingId('')
    }
  }

  const makePrivate = async () => {
    if (!activeEntry?.isPublic || makingPrivate) return
    setMakingPrivate(true)
    setError('')
    try {
      const updated = await setWritingEntryVisibility(activeEntry._id, false)
      setEntries((current) => current.map((entry) => entry._id === updated._id ? updated : entry))
      setActiveEntry(updated)
      setNotice('This writing is private again.')
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not make this writing private.')
    } finally {
      setMakingPrivate(false)
    }
  }

  const useRewrite = () => {
    if (!activeEntry?.analysis?.suggestedRewrite) return
    setContent(activeEntry.analysis.suggestedRewrite)
    setActiveEntry(null)
    setNotice('Rewrite copied into your editor. Make it sound like you, then review again.')
  }

  return (
    <section className="studio-page" aria-labelledby="studio-title">
      <header className="studio-heading">
        <div>
          <span className="section-eyebrow"><LockKeyhole size={12} /> JUST FOR YOU</span>
          <h1 id="studio-title">Practice Studio</h1>
          <p>A quiet space to write, get thoughtful feedback, and find your next best sentence.</p>
        </div>
        {activeEntry && <button className="studio-new-button" type="button" onClick={startNew}><Plus size={14} /> New piece</button>}
      </header>

      {error && <div className="studio-alert studio-alert-error" role="alert">{error}</div>}
      {notice && <div className="studio-alert studio-alert-success" role="status">{notice}</div>}

      <div className="studio-columns">
        <section className="studio-editor-panel">
          <div className="studio-panel-heading">
            <span className="studio-panel-icon"><PenLine size={16} /></span>
            <div><span className="section-eyebrow">YOUR DRAFT</span><h2>{activeEntry ? 'Your writing' : 'Start anywhere'}</h2></div>
            {activeEntry && <span className="private-label"><LockKeyhole size={11} /> Saved privately</span>}
          </div>
          <form onSubmit={reviewWriting}>
            <div className="studio-field-row">
              <label className="studio-field studio-type-field"><span>Writing type</span>
                <select value={category} onChange={(event) => setCategory(event.target.value)} disabled={reviewing}>
                  {practiceTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                </select>
              </label>
              <label className="studio-field"><span>Title <small>Optional</small></span>
                <input maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A small moment, a big idea…" disabled={reviewing} />
              </label>
            </div>
            <label className="studio-field studio-topic-field"><span>Prompt or notes <small>Optional</small></span>
              <input maxLength={2200} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="What are you trying to express?" disabled={reviewing} />
            </label>
            <label className="studio-field studio-writing-field"><span>Your writing <small>Only you can see this</small></span>
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                maxLength={10000}
                rows={14}
                placeholder="There is no perfect first sentence. Begin with what you remember, notice, or wonder about…"
                disabled={reviewing}
              />
            </label>
            <div className="studio-editor-footer">
              <span>{content.trim() ? content.trim().split(/\s+/).length : 0} words · {content.length.toLocaleString()} / 10,000 characters</span>
              <button className="studio-review-button" type="submit" disabled={reviewing || content.trim().length < 20}>
                {reviewing ? <><LoaderCircle size={15} className="spin" /> Reading…</> : <><Sparkles size={15} /> Get AI feedback</>}
              </button>
            </div>
          </form>

          {activeEntry && (
            <section className="studio-feedback" aria-labelledby="studio-feedback-title">
              <div className="studio-feedback-top">
                <div><span className="section-eyebrow">YOUR COACH’S NOTES</span><h3 id="studio-feedback-title">{activeEntry.title || 'A little feedback to keep'}</h3></div>
                <div className="studio-score"><strong>{activeEntry.analysis.score}</strong><span>/100</span></div>
              </div>
              <div className="studio-rubric">
                {scoreCriteria.map(([key, label]) => (
                  <div className="studio-rubric-item" key={key}>
                    <span><small>{label}</small><b>{activeEntry.analysis.criteria[key]}<em>/25</em></b></span>
                    <div><i style={{ width: `${activeEntry.analysis.criteria[key] * 4}%` }} /></div>
                  </div>
                ))}
              </div>
              <div className="studio-coach-note"><MessageSquareText size={15} /><p>{activeEntry.analysis.feedback}</p></div>
              {activeEntry.analysis.corrections?.length > 0 && (
                <div className="studio-feedback-list">
                  <h4><Check size={14} /> Two useful tweaks</h4>
                  {activeEntry.analysis.corrections.slice(0, 3).map((correction, index) => (
                    <div className="studio-correction" key={`${correction.original}-${index}`}>
                      <div><s>{correction.original}</s><ChevronRight size={13} /><strong>{correction.suggestion}</strong></div>
                      <p>{correction.explanation}</p>
                    </div>
                  ))}
                </div>
              )}
              {activeEntry.analysis.suggestedRewrite && (
                <div className="studio-rewrite">
                  <div><div><span className="section-eyebrow">A POSSIBLE REWRITE</span><p>{activeEntry.analysis.suggestedRewrite}</p></div></div>
                  <button type="button" onClick={useRewrite}><Copy size={13} /> Use as a starting point</button>
                </div>
              )}
              {activeEntry.isPublic && (
                <button className="studio-private-button" type="button" disabled={makingPrivate} onClick={makePrivate}>
                  {makingPrivate ? <LoaderCircle size={13} className="spin" /> : <EyeOff size={13} />} Make this writing private
                </button>
              )}
            </section>
          )}
        </section>

        <aside className="studio-history-panel">
          <div className="studio-history-heading">
            <div><span className="section-eyebrow">YOUR JOURNEY</span><h2>Recent writing</h2></div>
            <span className="studio-history-count">{entries.length}</span>
          </div>
          <p className="studio-history-intro">Every attempt is progress. Come back to a piece whenever you like.</p>
          {loadingHistory ? (
            <div className="studio-history-state"><LoaderCircle size={15} className="spin" /> Loading your history…</div>
          ) : !entries.length ? (
            <div className="studio-history-empty"><span><BookOpen size={19} /></span><strong>Your first page is waiting</strong><p>After your first AI review, your writing will appear here.</p></div>
          ) : (
            <div className="studio-history-groups">
              {groupedEntries.map(([day, dayEntries]) => (
                <section key={day} className="studio-history-group">
                  <h3>{day}</h3>
                  {dayEntries.map((entry) => (
                    <div className={activeEntry?._id === entry._id ? 'studio-history-entry selected' : 'studio-history-entry'} key={entry._id}>
                      <button type="button" onClick={() => openEntry(entry)} aria-pressed={activeEntry?._id === entry._id}>
                        <span className="studio-entry-icon"><FileText size={14} /></span>
                        <span className="studio-entry-copy"><strong>{entry.title || entry.topic || practiceTypes.find((type) => type.value === entry.category)?.label || 'Writing'}</strong><small>{new Date(entry.createdAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}{entry.isPublic ? ' · Shared' : ' · Private'}</small></span>
                        <span className="studio-entry-score">{entry.analysis.score}</span>
                        <ChevronRight size={13} />
                      </button>
                      <button className="studio-entry-delete" type="button" disabled={deletingId === entry._id} onClick={() => removeEntry(entry._id)} aria-label="Delete saved writing">
                        {deletingId === entry._id ? <LoaderCircle size={13} className="spin" /> : <Trash2 size={13} />}
                      </button>
                    </div>
                  ))}
                </section>
              ))}
            </div>
          )}
          <div className="studio-history-foot"><Clock3 size={13} /> Your writing stays private unless you choose to share it.</div>
        </aside>
      </div>
    </section>
  )
}

export default WritingCoach
