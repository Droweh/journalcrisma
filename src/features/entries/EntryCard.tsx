import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { formatEntryDate } from '../../lib/dates'
import type { EntryListItem } from './entriesApi'
import { moodLabel } from './moods'

export function EntryCard({ entry }: { entry: EntryListItem }) {
  const text = entry.content.trim()
  const mood = moodLabel(entry.mood)

  return (
    <Card as="li" className="entry-card">
      <Link to={`/entrada/${entry.id}`} className="entry-card-link">
        <time dateTime={entry.entry_date} className="entry-date">
          {formatEntryDate(entry.entry_date)}
        </time>
        <h2>{entry.title.trim() || 'Sin título'}</h2>
        {text && (
          <p className="entry-excerpt">
            {text.slice(0, 140)}
            {text.length > 140 ? '…' : ''}
          </p>
        )}
        {(mood || entry.tags.length > 0) && (
          <div className="entry-card-meta">
            {mood && <span className="mood-badge">{mood}</span>}
            {entry.tags.length > 0 && (
              <ul className="tag-list" aria-label="Etiquetas">
                {entry.tags.map((tag) => (
                  <li key={tag} className="tag-chip">
                    {tag}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Link>
    </Card>
  )
}
