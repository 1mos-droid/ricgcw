import React from 'react';
import { Box, Button, Chip, IconButton, InputAdornment, TextField, Tooltip } from '@mui/material';
import { Download, NotebookPen, Plus, Tag, Trash2 } from 'lucide-react';
import Section from '../../page/Section';
import EmptyState from '../../page/EmptyState';
import './bible.css';

/** Sermon journal editor plus the list of notes saved on this device. */
export default function NotesPanel({ notes }) {
  const { savedNotes, activeNote, form, updateForm, removeReference, saveNote, newNote, loadNote, deleteNote, exportNote } = notes;
  const refs = activeNote?.scriptureReferences || [];

  return (
    <div className="bv-notes">
      <Section
        title={activeNote ? 'Edit note' : 'New note'}
        description="Saved on this device."
        actions={(
          <Tooltip title="Start a new note">
            <IconButton size="small" aria-label="Start a new note" onClick={newNote}><Plus size={18} strokeWidth={1.75} /></IconButton>
          </Tooltip>
        )}
      >
        <form className="bv-notes-form" onSubmit={saveNote}>
          <TextField label="Sermon title" required fullWidth size="small" value={form.title} onChange={(e) => updateForm({ title: e.target.value })} />
          <TextField label="Preacher" fullWidth size="small" value={form.preacher} onChange={(e) => updateForm({ preacher: e.target.value })} />
          <TextField
            label="Tags"
            fullWidth
            size="small"
            placeholder="Grace, worship, faith"
            helperText="Separate tags with commas."
            value={form.tags}
            onChange={(e) => updateForm({ tags: e.target.value })}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Tag size={14} strokeWidth={1.75} /></InputAdornment> } }}
          />
          {refs.length > 0 && (
            <div className="bv-refs" aria-label="Scripture references">
              {refs.map((ref) => (
                <Chip key={ref} label={ref} size="small" color="primary" variant="outlined" onDelete={() => removeReference(ref)} />
              ))}
            </div>
          )}
          <TextField
            label="Notes"
            multiline
            minRows={8}
            fullWidth
            placeholder="Outline, key points, things to act on…"
            value={form.notesText}
            onChange={(e) => updateForm({ notesText: e.target.value })}
          />
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button type="submit" variant="contained" fullWidth>Save note</Button>
            <Tooltip title="Download as Word">
              <Button variant="outlined" onClick={exportNote} aria-label="Download note as a Word document" sx={{ minWidth: 44, px: 1.25 }}>
                <Download size={18} strokeWidth={1.75} />
              </Button>
            </Tooltip>
          </Box>
        </form>
      </Section>

      <Section title="Saved notes" padding="none" actions={<span className="mono" style={{ fontSize: 12.5, color: 'var(--text-tertiary)' }}>{savedNotes.length}</span>}>
        {savedNotes.length === 0 ? (
          <EmptyState compact icon={NotebookPen} title="No saved notes" description="Tap a verse to add it to a note, or start writing above." />
        ) : (
          <div>
            {savedNotes.map((note) => (
              <div
                key={note.id}
                className="bv-note-row"
                role="button"
                tabIndex={0}
                aria-current={activeNote?.id === note.id}
                onClick={() => loadNote(note)}
                onKeyDown={(e) => { if (e.key === 'Enter') loadNote(note); }}
              >
                <div>
                  <strong>{note.title}</strong>
                  <span>{note.preacher || 'No preacher'} · <span className="mono">{note.date}</span></span>
                </div>
                <Tooltip title="Delete note">
                  <IconButton size="small" aria-label={`Delete ${note.title}`} onClick={(e) => { e.stopPropagation(); deleteNote(note.id); }}>
                    <Trash2 size={16} strokeWidth={1.75} />
                  </IconButton>
                </Tooltip>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}
