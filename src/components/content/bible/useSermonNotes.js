import { useEffect, useState } from 'react';
import { createSermonNote, addScriptureToNote, addTagToNote, formatNotesForExport } from '../../../utils/sermonNotes';

const STORAGE_KEY = 'ricgcw_sermon_notes';
const EMPTY_FORM = { title: '', preacher: '', notesText: '', tags: '' };
const today = () => new Date().toISOString().split('T')[0];
const parseTags = (value) => value.split(',').map((t) => t.trim()).filter((t) => t.length > 0);

const readSaved = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

/**
 * Sermon journal state, persisted to localStorage on this device only.
 * @param {(message: string, severity?: string) => void} notify
 */
export default function useSermonNotes(notify) {
  const [savedNotes, setSavedNotes] = useState(readSaved);
  const [activeNote, setActiveNote] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedNotes));
  }, [savedNotes]);

  const updateForm = (fields) => setForm((prev) => ({ ...prev, ...fields }));

  /** Adds "Book 1:2" references, starting a note titled after the chapter when none is open. */
  const addReferences = (refs, { bookName, chapterNumber }) => {
    if (!refs.length) return;
    let note = activeNote || createSermonNote(`Study of ${bookName} ${chapterNumber}`, '', '', '');
    refs.forEach((ref) => { note = addScriptureToNote(note, ref); });
    setActiveNote(note);
    setForm((prev) => ({ ...prev, title: note.title, preacher: note.preacher, notesText: note.notesText, tags: note.tags.join(', ') }));
    notify(refs.length === 1 ? `Added ${refs[0]} reference to notes.` : `Added ${refs.length} references to notes.`, 'success');
  };

  const removeReference = (ref) => {
    if (!activeNote) return;
    setActiveNote({ ...activeNote, scriptureReferences: activeNote.scriptureReferences.filter((r) => r !== ref) });
  };

  const saveNote = (event) => {
    event?.preventDefault();
    if (!form.title.trim()) {
      notify('Please enter a sermon title.', 'warning');
      return;
    }
    const tagList = parseTags(form.tags);
    let noteToSave;
    if (activeNote) {
      noteToSave = { ...activeNote, title: form.title.trim(), preacher: form.preacher.trim(), notesText: form.notesText, tags: tagList };
      setSavedNotes((prev) => (prev.some((n) => n.id === noteToSave.id)
        ? prev.map((n) => (n.id === noteToSave.id ? noteToSave : n))
        : [noteToSave, ...prev]));
    } else {
      noteToSave = createSermonNote(form.title.trim(), form.preacher.trim(), today(), form.notesText);
      tagList.forEach((tag) => { noteToSave = addTagToNote(noteToSave, tag); });
      setSavedNotes((prev) => [noteToSave, ...prev]);
    }
    setActiveNote(noteToSave);
    notify('Study Journal saved successfully!', 'success');
  };

  const newNote = () => {
    setActiveNote(null);
    setForm(EMPTY_FORM);
  };

  const loadNote = (note) => {
    setActiveNote(note);
    setForm({ title: note.title, preacher: note.preacher, notesText: note.notesText, tags: note.tags.join(', ') });
  };

  const deleteNote = (noteId) => {
    setSavedNotes((prev) => prev.filter((n) => n.id !== noteId));
    if (activeNote?.id === noteId) newNote();
    notify('Sermon note deleted.', 'info');
  };

  const exportNote = () => {
    if (!form.title.trim()) {
      notify('Please enter a title before exporting.', 'warning');
      return;
    }
    const noteToExport = activeNote || {
      title: form.title.trim(),
      preacher: form.preacher.trim(),
      date: today(),
      notesText: form.notesText,
      tags: parseTags(form.tags),
      scriptureReferences: [],
    };
    const file = new Blob([formatNotesForExport(noteToExport)], { type: 'text/plain' });
    const url = URL.createObjectURL(file);
    const element = document.createElement('a');
    element.href = url;
    element.download = `${noteToExport.title.replace(/\s+/g, '_')}_study_journal.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    notify('Journal notes downloaded!', 'success');
  };

  return { savedNotes, activeNote, form, updateForm, addReferences, removeReference, saveNote, newNote, loadNote, deleteNote, exportNote };
}
