import React from 'react';
import { Badge, Button, IconButton, InputAdornment, MenuItem, Select, TextField, Tooltip } from '@mui/material';
import { AArrowDown, AArrowUp, ChevronDown, ChevronLeft, ChevronRight, NotebookPen, Search, X } from 'lucide-react';
import { BIBLE_VERSIONS } from '../../../data/bibleData';
import './bible.css';

const ICON = { size: 18, strokeWidth: 1.75 };

/** Sticky reader toolbar: passage picker, chapter steps, translation, type size, search and notes. */
export default function ReaderToolbar({
  passageLabel,
  onOpenPicker,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  version,
  onVersionChange,
  fontSize,
  onFontSize,
  minFont,
  maxFont,
  searchOpen,
  onToggleSearch,
  searchTerm,
  onSearchChange,
  notesOpen,
  onToggleNotes,
  referenceCount,
}) {
  return (
    <div className="bv-toolbar" role="toolbar" aria-label="Reader controls">
      <Button className="bv-passage" onClick={onOpenPicker} endIcon={<ChevronDown size={16} strokeWidth={1.75} />} aria-haspopup="dialog">
        <span className="bv-passage-label">{passageLabel || 'Choose a passage'}</span>
      </Button>
      <div className="bv-group bv-hide-sm">
        <Tooltip title="Previous chapter">
          <span><IconButton aria-label="Previous chapter" disabled={!hasPrev} onClick={onPrev}><ChevronLeft {...ICON} /></IconButton></span>
        </Tooltip>
        <Tooltip title="Next chapter">
          <span><IconButton aria-label="Next chapter" disabled={!hasNext} onClick={onNext}><ChevronRight {...ICON} /></IconButton></span>
        </Tooltip>
      </div>

      <Select
        className="bv-select"
        size="small"
        value={version}
        onChange={(event) => onVersionChange(event.target.value)}
        inputProps={{ 'aria-label': 'Translation' }}
        renderValue={(value) => <span className="mono">{value}</span>}
      >
        {BIBLE_VERSIONS.map((v) => (
          <MenuItem key={v.id} value={v.id}>
            <span className="mono" style={{ minWidth: 48, display: 'inline-block' }}>{v.id}</span>{v.label}
          </MenuItem>
        ))}
      </Select>

      <div className="bv-group bv-hide-sm" aria-label="Text size">
        <Tooltip title="Smaller text">
          <span><IconButton aria-label="Smaller text" disabled={fontSize <= minFont} onClick={() => onFontSize(fontSize - 1)}><AArrowDown {...ICON} /></IconButton></span>
        </Tooltip>
        <span className="bv-size" aria-live="polite">{fontSize}</span>
        <Tooltip title="Larger text">
          <span><IconButton aria-label="Larger text" disabled={fontSize >= maxFont} onClick={() => onFontSize(fontSize + 1)}><AArrowUp {...ICON} /></IconButton></span>
        </Tooltip>
      </div>

      <span className="bv-spacer" />

      <Tooltip title="Search this chapter">
        <IconButton aria-label="Search this chapter" aria-pressed={searchOpen} onClick={onToggleSearch}>
          {searchOpen ? <X {...ICON} /> : <Search {...ICON} />}
        </IconButton>
      </Tooltip>
      <Tooltip title={notesOpen ? 'Hide notes' : 'Sermon notes'}>
        <IconButton aria-label={notesOpen ? 'Hide notes' : 'Sermon notes'} aria-pressed={notesOpen} onClick={onToggleNotes} color={notesOpen ? 'primary' : 'default'}>
          <Badge badgeContent={referenceCount} color="primary" max={99}>
            <NotebookPen {...ICON} />
          </Badge>
        </IconButton>
      </Tooltip>

      {searchOpen && (
        <TextField
          className="bv-search"
          size="small"
          autoFocus
          fullWidth
          placeholder={`Search ${version} in this chapter`}
          value={searchTerm}
          onChange={(event) => onSearchChange(event.target.value)}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search size={16} strokeWidth={1.75} /></InputAdornment> } }}
        />
      )}
    </div>
  );
}
