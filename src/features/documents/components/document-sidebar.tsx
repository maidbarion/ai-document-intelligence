'use client';

import { useRef, useState, type DragEvent } from 'react';
import CloudUploadOutlined from '@mui/icons-material/CloudUploadOutlined';
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined';
import { Alert, Box, Button, CircularProgress, Divider, Paper, Stack, Typography } from '@mui/material';
import type { DocumentState } from '../use-document-processing';

type Props = {
  state: DocumentState;
  onUpload: (files: FileList) => void;
  onSample: () => void;
  onClear: () => void;
  onRetry: () => void;
};

export function DocumentSidebar({ state, onUpload, onSample, onClear, onRetry }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const busy = state.status === 'processing';
  const hasDocument = state.status === 'success';

  function stopDragging() {
    dragDepth.current = 0;
    setDragging(false);
  }

  function enterDropZone(event: DragEvent) {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    dragDepth.current++;
    setDragging(true);
  }

  return (
    <Paper component="aside" aria-labelledby="documents-heading" variant="outlined" sx={{ p: 2.5 }}>
      <Stack spacing={2}>
        <Typography id="documents-heading" component="h2" variant="h2">Documents</Typography>
        <Box
          onDragEnter={enterDropZone}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes('Files')) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = busy ? 'none' : 'copy';
          }}
          onDragLeave={() => {
            dragDepth.current = Math.max(0, dragDepth.current - 1);
            if (dragDepth.current === 0) setDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            stopDragging();
            if (!busy) onUpload(event.dataTransfer.files);
          }}
          sx={{
            border: 1, borderStyle: 'dashed', borderRadius: 1, p: 2, textAlign: 'center',
            borderColor: dragging && !busy ? 'secondary.main' : 'divider',
            bgcolor: dragging && !busy ? 'secondary.light' : 'background.default',
          }}
        >
          <CloudUploadOutlined color="secondary" />
          <input
            ref={input}
            type="file"
            accept=".pdf,application/pdf"
            hidden
            disabled={busy}
            onChange={(event) => {
              if (event.currentTarget.files) onUpload(event.currentTarget.files);
              event.currentTarget.value = '';
            }}
          />
          <Button fullWidth disabled={busy} onClick={() => input.current?.click()}
            aria-describedby="document-upload-help" sx={{ minHeight: 44 }}>
            {hasDocument ? 'Replace PDF' : 'Upload PDF'}
          </Button>
          <Typography id="document-upload-help" variant="body2" color="text.secondary">
            {dragging && !busy ? 'Drop your PDF here' : 'Drop one PDF here or choose a file. Up to 4 MiB.'}
          </Typography>
        </Box>
        <Button variant="outlined" disabled={busy} onClick={onSample} sx={{ minHeight: 44 }}>
          Try sample document
        </Button>
        <Divider />
        <Typography component="h3" variant="subtitle2">Active document</Typography>
        <Stack direction="row" spacing={1} role="status"
          sx={{ alignItems: 'center', color: 'text.secondary', overflowWrap: 'anywhere' }}>
          {busy ? <CircularProgress size={18} aria-label="Processing PDF" /> : <DescriptionOutlined fontSize="small" />}
          <Typography variant="body2">
            {hasDocument ? state.document.fileName : busy ? 'Processing PDF…' : 'No document selected'}
          </Typography>
        </Stack>
        {(busy || hasDocument) && (
          <Button onClick={onClear} sx={{ minHeight: 44 }}>{busy ? 'Cancel' : 'Remove document'}</Button>
        )}
        {state.status === 'error' && (
          <Alert severity="error">
            {state.message}
            {state.retry !== undefined && <Button onClick={onRetry} sx={{ minHeight: 44 }}>Retry</Button>}
          </Alert>
        )}
      </Stack>
    </Paper>
  );
}
