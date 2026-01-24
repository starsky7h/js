import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

const safeArray = (value) => (Array.isArray(value) ? value : []);

function formatTimestamp(value) {
  const num = typeof value === 'string' ? Number(value) : value;
  if (!num || Number.isNaN(num)) return '';
  const dt = new Date(num);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleString();
}

function buildColumnRows(task, columns) {
  if (!task || !columns) return [];

  return columns.map((column, index) => {
    const starts = safeArray(task.starts?.[String(index)]);
    const ends = safeArray(task.ends?.[String(index)]);

    const entered = starts.length ? Math.min(...starts.map((v) => Number(v))).toString() : '';
    const left = ends.length ? Math.max(...ends.map((v) => Number(v))).toString() : '';

    const durationMs = task.durations?.[String(index)] ?? 0;

    const statusHistoryCount = starts.length;

    return {
      columnName: column?.name ?? String(index),
      entered,
      left,
      durationMs,
      statusHistoryCount,
    };
  });
}

function getCurrentColumnName(task, columns) {
  if (!task || !columns) return null;

  for (let idx = columns.length - 1; idx >= 0; idx -= 1) {
    const starts = safeArray(task.starts?.[String(idx)]);
    if (!starts.length) continue;
    const ends = safeArray(task.ends?.[String(idx)]);

    if (ends.length < starts.length) {
      return columns[idx]?.name ?? String(idx);
    }
  }

  return null;
}

export default function TaskDetailsDialog({
  taskKey,
  task,
  columns,
  jiraDomain,
  durationToReadableFormat,
  dateFormat,
  triggerTooltip = 'Show task details',
  triggerIcon = 'visibility',
  triggerAsLink = false,
}) {
  const [open, setOpen] = useState(false);
  const [showRaw, setShowRaw] = useState(false);

  const rows = useMemo(() => buildColumnRows(task, columns), [task, columns]);
  const currentColumnName = useMemo(() => getCurrentColumnName(task, columns), [task, columns]);

  const totalTimeMs = useMemo(
    () => rows.reduce((acc, r) => acc + (Number(r.durationMs) || 0), 0),
    [rows]
  );

  const TriggerIcon = triggerIcon === 'info' ? InfoOutlinedIcon : VisibilityOutlinedIcon;

  if (!taskKey) return null;

  const trigger = triggerAsLink ? (
    <Link
      component="button"
      variant="body2"
      onClick={() => setOpen(true)}
      sx={{ cursor: 'pointer', textDecoration: 'underline' }}
    >
      {taskKey}
    </Link>
  ) : (
    <Tooltip title={triggerTooltip} placement="top" arrow>
      <IconButton size="small" onClick={() => setOpen(true)} aria-label="show task details">
        <TriggerIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  );

  return (
    <>
      {trigger}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Typography variant="h6">{taskKey}</Typography>
            {currentColumnName ? (
              <Typography variant="body2" color="text.secondary">
                Current column: <b>{currentColumnName}</b>
              </Typography>
            ) : null}
          </Box>
          {jiraDomain && (
            <Button
              variant="outlined"
              component={Link}
              href={`${jiraDomain}/browse/${taskKey}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in Jira
            </Button>
          )}
        </DialogTitle>
        <DialogContent>
          <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
            <Table size="small" aria-label="task details table">
              <TableHead>
                <TableRow>
                  <TableCell>Column</TableCell>
                  <TableCell>Entered</TableCell>
                  <TableCell>Left</TableCell>
                  <TableCell align="right">Duration</TableCell>
                  <TableCell align="right">Status history</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.columnName}>
                    <TableCell sx={{ fontWeight: 600 }}>{r.columnName}</TableCell>
                    <TableCell>{formatTimestamp(r.entered)}</TableCell>
                    <TableCell>{formatTimestamp(r.left)}</TableCell>
                    <TableCell align="right">
                      {r.durationMs && durationToReadableFormat
                        ? durationToReadableFormat(r.durationMs, dateFormat)
                        : ''}
                    </TableCell>
                    <TableCell align="right">
                      {r.statusHistoryCount ? <Chip size="small" label={r.statusHistoryCount} /> : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mt: 2 }}>
            <Paper variant="outlined" sx={{ borderRadius: 2, p: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Time in columns
              </Typography>
              <Table size="small" aria-label="time in columns table">
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={`time-${r.columnName}`}>
                      <TableCell sx={{ fontWeight: 600, borderBottom: 'none' }}>{r.columnName}</TableCell>
                      <TableCell sx={{ borderBottom: 'none' }} align="right">
                        {r.durationMs && durationToReadableFormat
                          ? durationToReadableFormat(r.durationMs, dateFormat)
                          : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
            <Paper variant="outlined" sx={{ borderRadius: 2, p: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Summary
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Typography variant="body2">
                  Total time (all columns):{' '}
                  <b>
                    {durationToReadableFormat && totalTimeMs
                      ? durationToReadableFormat(totalTimeMs, dateFormat)
                      : '-'}
                  </b>
                </Typography>
              </Box>
            </Paper>
          </Box>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="subtitle2">Raw Task JSON</Typography>
              <IconButton
                size="small"
                aria-label="copy raw task json"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(JSON.stringify({ key: taskKey, ...task }, null, 2));
                  } catch (e) {
                    // ignore
                  }
                }}
              >
                <ContentCopyIcon fontSize="small" />
              </IconButton>
            </Box>
            <IconButton size="small" onClick={() => setShowRaw((v) => !v)} aria-label="toggle raw json">
              {showRaw ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            </IconButton>
          </Box>

          {showRaw ? (
            <Paper
              variant="outlined"
              sx={{ borderRadius: 2, p: 2, mt: 1, maxHeight: 240, overflow: 'auto' }}
            >
              <pre style={{ margin: 0, fontSize: 12 }}>
                {JSON.stringify({ key: taskKey, ...task }, null, 2)}
              </pre>
            </Paper>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
