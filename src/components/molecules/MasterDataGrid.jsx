import React, { useState } from 'react';
import '../page/page.css';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Checkbox,
  TablePagination,
  TableSortLabel,
  Box,
  Typography,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { ChevronRight } from 'lucide-react';

const MasterDataGrid = ({
  columns = [],
  rows = [],
  title,
  actions,
  onRowClick,
  selectable = true,
  selected = [],
  onSelectionChange,
  pagination = true,
  sortable = true,
}) => {
  const theme = useTheme();
  const isCards = useMediaQuery(theme.breakpoints.down('md'));
  const [localSelected, setLocalSelected] = useState([]);
  const activeSelected = onSelectionChange ? selected : localSelected;
  const setActiveSelected = onSelectionChange ? onSelectionChange : setLocalSelected;
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState('');
  const [order, setOrder] = useState('asc');

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = rows.map((n) => n.id);
      setActiveSelected(newSelected);
      return;
    }
    setActiveSelected([]);
  };

  const handleCheckboxClick = (id) => {
    const selectedIndex = activeSelected.indexOf(id);
    let newSelected = [];

    if (selectedIndex === -1) {
      newSelected = newSelected.concat(activeSelected, id);
    } else if (selectedIndex === 0) {
      newSelected = newSelected.concat(activeSelected.slice(1));
    } else if (selectedIndex === activeSelected.length - 1) {
      newSelected = newSelected.concat(activeSelected.slice(0, -1));
    } else if (selectedIndex > 0) {
      newSelected = newSelected.concat(
        activeSelected.slice(0, selectedIndex),
        activeSelected.slice(selectedIndex + 1)
      );
    }

    setActiveSelected(newSelected);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleRequestSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const isSelected = (id) => activeSelected.indexOf(id) !== -1;
  const sortedRows = orderBy ? [...rows].sort((first, second) => {
    const left = first[orderBy] ?? '';
    const right = second[orderBy] ?? '';
    const comparison = typeof left === 'number' && typeof right === 'number'
      ? left - right
      : String(left).localeCompare(String(right), undefined, { numeric: true });
    return order === 'asc' ? comparison : -comparison;
  }) : rows;
  const safePage = Math.min(page, Math.max(0, Math.ceil(rows.length / rowsPerPage) - 1));

  return (
    <Box sx={{ width: '100%' }}>
      <Paper sx={{ width: '100%', mb: 2, overflow: 'hidden', boxShadow: 'none' }}>
        {(title || actions) && (
          <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 1.75, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
            <Typography variant="h6" component="h2">
              {title}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>{actions}</Box>
          </Box>
        )}
        {isCards ? (
          <ul className="pg-cards" aria-label={title || 'Records'}>
            {(pagination ? sortedRows.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage) : sortedRows).map((row) => {
              const [first, ...rest] = columns;
              const isItemSelected = isSelected(row.id);
              const open = onRowClick ? () => onRowClick(row.id) : undefined;
              return (
                <li key={row.id}>
                  <div
                    className="pg-card"
                    data-clickable={Boolean(open)}
                    role={open ? 'button' : undefined}
                    tabIndex={open ? 0 : undefined}
                    onClick={open}
                    onKeyDown={(event) => {
                      if (open && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                        event.preventDefault();
                        open();
                      }
                    }}
                    style={isItemSelected ? { background: 'var(--color-primary-soft)' } : undefined}
                  >
                    {selectable && (
                      <Checkbox
                        size="small"
                        checked={isItemSelected}
                        onClick={(e) => { e.stopPropagation(); handleCheckboxClick(row.id); }}
                        onChange={() => {}}
                        inputProps={{ 'aria-label': `Select ${row.name || row.id}` }}
                        sx={{ ml: -1, mt: -0.5 }}
                      />
                    )}
                    <div className="pg-card-main">
                      {first && <div className="pg-card-title">{first.render ? first.render(row[first.id], row) : row[first.id]}</div>}
                      {rest.length > 0 && (
                        <div className="pg-card-meta">
                          {rest.map((column) => (
                            <span key={column.id}><b>{column.label}</b>{column.render ? column.render(row[column.id], row) : row[column.id]}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    {open && <ChevronRight className="pg-card-chevron" size={18} strokeWidth={1.75} aria-hidden="true" />}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
        <TableContainer sx={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <Table aria-label={title || 'Records'} size="medium">
            <TableHead>
              <TableRow>
                {selectable && (
                  <TableCell padding="checkbox">
                    <Checkbox
                      color="primary"
                      indeterminate={activeSelected.length > 0 && activeSelected.length < rows.length}
                      checked={rows.length > 0 && activeSelected.length === rows.length}
                      onChange={handleSelectAllClick}
                      inputProps={{ 'aria-label': 'select all items' }}
                    />
                  </TableCell>
                )}
                {columns.map((column) => (
                  <TableCell
                    key={column.id}
                    align={column.align || 'left'}
                    padding={column.disablePadding ? 'none' : 'normal'}
                    sortDirection={orderBy === column.id ? order : false}
                  >
                    {sortable ? <TableSortLabel
                      active={orderBy === column.id}
                      direction={orderBy === column.id ? order : 'asc'}
                      onClick={() => handleRequestSort(column.id)}
                    >
                      {column.label}
                    </TableSortLabel> : column.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {(pagination ? sortedRows.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage) : sortedRows)
                .map((row) => {
                  const isItemSelected = isSelected(row.id);

                  return (
                    <TableRow
                      hover
                      onClick={() => {
                        if (onRowClick) onRowClick(row.id);
                      }}
                      aria-selected={isItemSelected}
                      tabIndex={onRowClick ? 0 : undefined}
                      onKeyDown={(event) => {
                        if (event.target === event.currentTarget && onRowClick && (event.key === 'Enter' || event.key === ' ')) {
                          event.preventDefault();
                          onRowClick(row.id);
                        }
                      }}
                      key={row.id}
                      selected={isItemSelected}
                      sx={{ cursor: onRowClick ? 'pointer' : 'default' }}
                    >
                      {selectable && (
                        <TableCell 
                          padding="checkbox"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCheckboxClick(row.id);
                          }}
                        >
                          <Checkbox
                            color="primary"
                            checked={isItemSelected}
                            onChange={() => {}}
                            inputProps={{ 'aria-label': `Select ${row.name || row.id}` }}
                          />
                        </TableCell>
                      )}
                      {columns.map((column) => {
                        const value = row[column.id];
                        return (
                          <TableCell 
                            key={column.id} 
                            align={column.align || 'left'}
                          >
                            {column.render ? column.render(value, row) : value}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </TableContainer>
        )}
        {pagination && <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={rows.length}
          rowsPerPage={rowsPerPage}
          page={safePage}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />}
      </Paper>
    </Box>
  );
};

export default MasterDataGrid;
