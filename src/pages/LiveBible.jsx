import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Box, Button, useMediaQuery, useTheme } from '@mui/material';
import { BookmarkPlus } from 'lucide-react';
import { BIBLE_VERSIONS } from '../data/bibleData';
import { useWorkspace } from '../context/WorkspaceContext';
import PageHeader from '../components/page/PageHeader';
import ResponsiveDialog from '../components/page/ResponsiveDialog';
import ReaderToolbar from '../components/content/bible/ReaderToolbar';
import PassagePicker from '../components/content/bible/PassagePicker';
import VerseReader from '../components/content/bible/VerseReader';
import NotesPanel from '../components/content/bible/NotesPanel';
import useBibleReader from '../components/content/bible/useBibleReader';
import useSermonNotes from '../components/content/bible/useSermonNotes';
import '../components/content/bible/bible.css';

const FONT_KEY = 'ricgcw_reader_font_size';
const MIN_FONT = 15;
const MAX_FONT = 26;
const readFont = () => {
  const stored = Number(localStorage.getItem(FONT_KEY));
  return stored >= MIN_FONT && stored <= MAX_FONT ? stored : 18;
};

const LiveBible = () => {
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up('lg'));
  const { showNotification } = useWorkspace();
  const notify = useCallback((message, severity = 'info') => showNotification?.(message, severity), [showNotification]);

  const [version, setVersion] = useState('KJV');
  const [fontSize, setFontSize] = useState(readFont);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notesPref, setNotesPref] = useState(null);
  const [selected, setSelected] = useState(() => new Set());

  const reader = useBibleReader(version, notify);
  const notes = useSermonNotes(notify);
  const deferredSearch = useDeferredValue(searchTerm);

  useEffect(() => {
    document.title = 'Live Bible | RICGCW';
  }, []);
  useEffect(() => {
    localStorage.setItem(FONT_KEY, String(fontSize));
  }, [fontSize]);

  // Clear the verse selection whenever the passage or translation changes.
  const passageKey = `${reader.chapterId}|${version}`;
  const [selectionKey, setSelectionKey] = useState(passageKey);
  if (selectionKey !== passageKey) {
    setSelectionKey(passageKey);
    setSelected(new Set());
  }

  // Notes default open beside the text on wide screens, closed (as a sheet) on narrow ones.
  const notesOpen = notesPref ?? isWide;

  const query = searchOpen ? deferredSearch.trim().toLowerCase() : '';
  const visibleVerses = useMemo(
    () => (query ? reader.verses.filter((v) => (v.text || '').toLowerCase().includes(query)) : reader.verses),
    [reader.verses, query],
  );

  const toggleVerse = (number) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(number)) next.delete(number); else next.add(number);
    return next;
  });

  const orderedSelection = useMemo(
    () => reader.verses.map((v) => v.number).filter((n) => selected.has(n)),
    [reader.verses, selected],
  );
  const selectionLabel = orderedSelection.length === 1
    ? `${reader.bookName} ${reader.chapterNumber}:${orderedSelection[0]}`
    : `${orderedSelection.length} verses selected`;

  const addSelectionToNotes = () => {
    const refs = orderedSelection.map((n) => `${reader.bookName} ${reader.chapterNumber}:${n}`);
    notes.addReferences(refs, { bookName: reader.bookName, chapterNumber: reader.chapterNumber });
    setSelected(new Set());
    if (!notesOpen) setNotesPref(true);
  };

  const versionLabel = BIBLE_VERSIONS.find((v) => v.id === version)?.label || version;
  const passageLabel = reader.bookName ? `${reader.bookName} ${reader.chapterNumber}` : '';
  const notesPanel = <NotesPanel notes={notes} />;

  return (
    <Box>
      <PageHeader title="Live Bible" description="Read a chapter, search it, and keep sermon notes beside the text." />

      <ReaderToolbar
        passageLabel={passageLabel}
        onOpenPicker={() => setPickerOpen(true)}
        hasPrev={reader.hasPrev}
        hasNext={reader.hasNext}
        onPrev={reader.goPrev}
        onNext={reader.goNext}
        version={version}
        onVersionChange={setVersion}
        fontSize={fontSize}
        onFontSize={(size) => setFontSize(Math.min(MAX_FONT, Math.max(MIN_FONT, size)))}
        minFont={MIN_FONT}
        maxFont={MAX_FONT}
        searchOpen={searchOpen}
        onToggleSearch={() => { setSearchOpen((open) => !open); setSearchTerm(''); }}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        notesOpen={notesOpen}
        onToggleNotes={() => setNotesPref(!notesOpen)}
        referenceCount={notes.activeNote?.scriptureReferences?.length || 0}
      />

      <div className="bv" data-notes={isWide && notesOpen}>
        <div style={{ minWidth: 0 }}>
          <VerseReader
            bookName={reader.bookName}
            chapterNumber={reader.chapterNumber}
            versionLabel={versionLabel}
            verses={visibleVerses}
            loading={reader.loading}
            searchQuery={query}
            selected={selected}
            onToggleVerse={toggleVerse}
            fontSize={fontSize}
            hasPrev={reader.hasPrev}
            hasNext={reader.hasNext}
            onPrev={reader.goPrev}
            onNext={reader.goNext}
          />
          {orderedSelection.length > 0 && (
            <div className="bv-actionbar" role="region" aria-label="Selected verses">
              <strong>{selectionLabel}</strong>
              <Button size="small" onClick={() => setSelected(new Set())}>Clear</Button>
              <Button size="small" variant="contained" startIcon={<BookmarkPlus size={16} strokeWidth={1.75} />} onClick={addSelectionToNotes}>
                Add to notes
              </Button>
            </div>
          )}
        </div>
        {isWide && notesOpen && <aside aria-label="Sermon notes">{notesPanel}</aside>}
      </div>

      {!isWide && (
        <ResponsiveDialog open={notesOpen} onClose={() => setNotesPref(false)} title="Sermon notes" fullScreenOnMobile maxWidth="sm">
          {notesPanel}
        </ResponsiveDialog>
      )}

      <PassagePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        books={reader.books}
        version={version}
        currentBookId={reader.bookId}
        currentChapterId={reader.chapterId}
        onSelect={reader.selectPassage}
      />
    </Box>
  );
};

export default LiveBible;
