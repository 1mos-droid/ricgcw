import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchBooks, fetchChapters, fetchChapterContent, translateToGenZ, VERSION_MAP } from '../../../utils/bibleApi';

const bibleIdFor = (version) => VERSION_MAP[version] || VERSION_MAP.KJV;

/**
 * Flattens the API.Bible JSON chapter tree into an ordered verse list.
 * @param {object} data chapter payload from fetchChapterContent
 * @param {string} version active translation id
 * @returns {{ number: string, text: string }[]}
 */
export const extractVerses = (data, version) => {
  const verseMap = {};
  const verseOrder = [];
  const walk = (items) => {
    if (!items) return;
    items.forEach((item) => {
      if (item.type === 'text' && item.attrs?.verseId) {
        const vId = item.attrs.verseId;
        if (!verseMap[vId]) {
          verseMap[vId] = { number: vId.split('.').pop(), text: '' };
          verseOrder.push(vId);
        }
        verseMap[vId].text += item.text;
      }
      if (item.items) walk(item.items);
    });
  };
  if (data?.content) walk(data.content);
  return verseOrder.map((id) => ({
    number: verseMap[id].number,
    text: version === 'GENZ' ? translateToGenZ(verseMap[id].text) : verseMap[id].text,
  }));
};

/**
 * Book, chapter and verse state for the reader. Keeps the current passage when
 * the translation changes and ignores responses that arrive out of order.
 * @param {string} version translation id (KJV, NIV, ...)
 * @param {(message: string, severity?: string) => void} notify
 */
export default function useBibleReader(version, notify) {
  const [books, setBooks] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [bookId, setBookId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [verses, setVerses] = useState([]);
  // Loading from the start: until the first chapter arrives (or a fetch
  // fails) the reader must not claim the chapter is unavailable.
  const [loading, setLoading] = useState(true);
  const pendingChapter = useRef(null);
  const notifyRef = useRef(notify);
  useEffect(() => { notifyRef.current = notify; }, [notify]);

  useEffect(() => {
    let cancelled = false;
    fetchBooks(bibleIdFor(version))
      .then((data) => {
        if (cancelled) return;
        setBooks(data);
        if (data.length > 0) setBookId((prev) => (prev && data.some((b) => b.id === prev) ? prev : data[0].id));
      })
      .catch((error) => {
        console.error('Error fetching books:', error);
        if (!cancelled) setLoading(false);
        notifyRef.current?.('Failed to connect to Bible API. Please check your API key.', 'error');
      });
    return () => { cancelled = true; };
  }, [version]);

  useEffect(() => {
    if (!bookId) return undefined;
    let cancelled = false;
    fetchChapters(bibleIdFor(version), bookId)
      .then((data) => {
        if (cancelled) return;
        setChapters(data);
        if (data.length === 0) setLoading(false);
        const wanted = pendingChapter.current;
        pendingChapter.current = null;
        setChapterId((prev) => {
          const keep = [wanted, prev].find((id) => id && data.some((c) => c.id === id));
          return keep || data.find((c) => c.number !== 'intro')?.id || data[0]?.id || '';
        });
      })
      .catch((error) => {
        console.error('Error fetching chapters:', error);
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [bookId, version]);

  useEffect(() => {
    if (!chapterId) return undefined;
    let cancelled = false;
    setLoading(true);
    fetchChapterContent(bibleIdFor(version), chapterId)
      .then((data) => { if (!cancelled) setVerses(extractVerses(data, version)); })
      .catch((error) => {
        console.error('Error fetching verse content:', error);
        if (!cancelled) setVerses([]);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [chapterId, version]);

  /** Jump straight to a book and chapter (from the picker). */
  const selectPassage = useCallback((nextBookId, nextChapterId) => {
    if (nextBookId === bookId) {
      if (nextChapterId) setChapterId(nextChapterId);
      return;
    }
    pendingChapter.current = nextChapterId || null;
    setBookId(nextBookId);
  }, [bookId]);

  const index = chapters.findIndex((c) => c.id === chapterId);
  const goPrev = useCallback(() => { if (index > 0) setChapterId(chapters[index - 1].id); }, [chapters, index]);
  const goNext = useCallback(() => { if (index >= 0 && index < chapters.length - 1) setChapterId(chapters[index + 1].id); }, [chapters, index]);

  const passage = useMemo(() => ({
    bookName: books.find((b) => b.id === bookId)?.name || '',
    chapterNumber: chapters.find((c) => c.id === chapterId)?.number || '',
  }), [books, bookId, chapters, chapterId]);

  return {
    books,
    chapters,
    bookId,
    chapterId,
    verses,
    loading,
    selectPassage,
    setChapterId,
    goPrev,
    goNext,
    hasPrev: index > 0,
    hasNext: index >= 0 && index < chapters.length - 1,
    ...passage,
  };
}
