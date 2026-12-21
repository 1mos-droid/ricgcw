import React, { useEffect, useMemo, useState } from 'react';
import { Skeleton } from '@mui/material';
import ResponsiveDialog from '../../page/ResponsiveDialog';
import Toolbar from '../../page/Toolbar';
import { fetchChapters, VERSION_MAP } from '../../../utils/bibleApi';
import './bible.css';

const OLD_TESTAMENT_BOOKS = 39;

/** Book and chapter picker. Chapters of the browsed book are fetched on demand (cached by bibleApi). */
export default function PassagePicker({ open, onClose, books, version, currentBookId, currentChapterId, onSelect }) {
  const [browseBookId, setBrowseBookId] = useState(currentBookId);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');

  // Re-sync the browsed book with the reader each time the picker opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) { setBrowseBookId(currentBookId); setQuery(''); }
  }

  useEffect(() => {
    if (!open || !browseBookId) return undefined;
    let cancelled = false;
    setLoading(true);
    fetchChapters(VERSION_MAP[version] || VERSION_MAP.KJV, browseBookId)
      .then((data) => { if (!cancelled) setChapters(data.filter((c) => c.number !== 'intro')); })
      .catch((error) => { console.error('Error fetching chapters:', error); if (!cancelled) setChapters([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [open, browseBookId, version]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const indexed = books.map((book, index) => ({ book, index })).filter(({ book }) => !q || book.name.toLowerCase().includes(q));
    if (books.length < 60) return [{ label: null, items: indexed }];
    return [
      { label: 'Old Testament', items: indexed.filter((b) => b.index < OLD_TESTAMENT_BOOKS) },
      { label: 'New Testament', items: indexed.filter((b) => b.index >= OLD_TESTAMENT_BOOKS) },
    ].filter((g) => g.items.length > 0);
  }, [books, query]);

  const browseName = books.find((b) => b.id === browseBookId)?.name;

  return (
    <ResponsiveDialog open={open} onClose={onClose} maxWidth="md" fullScreenOnMobile title="Go to passage" description="Pick a book, then a chapter.">
      <Toolbar search={{ value: query, onChange: setQuery, placeholder: 'Find a book' }} />
      <div className="bv-picker-cols">
        <nav className="bv-books" aria-label="Books">
          {groups.map((group) => (
            <React.Fragment key={group.label || 'all'}>
              {group.label && <h3>{group.label}</h3>}
              {group.items.map(({ book }) => (
                <button key={book.id} type="button" className="bv-book" aria-pressed={book.id === browseBookId} onClick={() => setBrowseBookId(book.id)}>
                  {book.name}
                </button>
              ))}
            </React.Fragment>
          ))}
          {groups.length === 0 && <p className="bv-picker-label" style={{ padding: 8 }}>No book matches “{query}”.</p>}
        </nav>
        <div>
          <p className="bv-picker-label">{browseName ? `${browseName} · chapters` : 'Chapters'}</p>
          <div className="bv-chapters" role="list">
            {loading
              ? Array.from({ length: 12 }, (_, i) => <Skeleton key={i} variant="rounded" height={44} />)
              : chapters.map((chapter) => (
                <button
                  key={chapter.id}
                  type="button"
                  role="listitem"
                  className="bv-chapter"
                  aria-current={chapter.id === currentChapterId}
                  aria-label={`${browseName} ${chapter.number}`}
                  onClick={() => { onSelect(browseBookId, chapter.id); onClose(); }}
                >
                  {chapter.number}
                </button>
              ))}
          </div>
        </div>
      </div>
    </ResponsiveDialog>
  );
}
