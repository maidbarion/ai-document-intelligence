'use client';

import { useEffect, useRef, useState, type DragEvent } from 'react';
import CloudUploadOutlined from '@mui/icons-material/CloudUploadOutlined';
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined';
import { Alert, Button, CircularProgress, Divider, Paper, Stack, Typography } from '@mui/material';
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
  const uploadButton = useRef<HTMLButtonElement>(null);
  const restoreUploadFocus = useRef(false);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const busy = state.status === 'processing';
  const hasDocument = state.status === 'success';

  useEffect(() => {
    if (state.status === 'idle' && restoreUploadFocus.current) {
      restoreUploadFocus.current = false;
      uploadButton.current?.focus();
    }
  }, [state.status]);

  function enterDropZone(event: DragEvent) {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    if (busy) return;
    dragDepth.current++;
    setDragging(true);
  }

  return (
    <Paper component="aside" aria-labelledby="documents-heading" variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack spacing={2.5}>
        <Typography id="documents-heading" component="h2" variant="h2">Documents</Typography>
        <Stack
          spacing={1.5}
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
            dragDepth.current = 0;
            setDragging(false);
            if (!busy) onUpload(event.dataTransfer.files);
          }}
          sx={{
            alignItems: 'center', border: 1, borderStyle: 'dashed', borderRadius: 1.5, p: 2,
            textAlign: 'center', borderColor: dragging && !busy ? 'secondary.main' : 'text.disabled',
            bgcolor: dragging && !busy ? 'secondary.light' : 'background.default',
            '&:focus-within': { borderColor: 'secondary.main', bgcolor: 'secondary.light' },
            ...(!busy && { '@media (hover: hover)': { '&:hover': { borderColor: 'secondary.main' } } }),
          }}
        >
          <CloudUploadOutlined color="secondary" aria-hidden="true" />
          <Typography id="document-upload-help" variant="body2" color="text.secondary">
            {dragging && !busy ? 'Release to upload your PDF.' : 'Drop one text-based PDF here. Maximum 4 MiB and 20 pages.'}
          </Typography>
          <input ref={input} type="file" accept=".pdf,application/pdf" hidden disabled={busy}
            onChange={(event) => {
              if (event.currentTarget.files) onUpload(event.currentTarget.files);
              event.currentTarget.value = '';
            }} />
          <Button ref={uploadButton} variant="contained" fullWidth disabled={busy} onClick={() => input.current?.click()}
            aria-describedby="document-upload-help" sx={{ minHeight: 44 }}>
            {hasDocument ? 'Replace PDF' : 'Upload PDF'}
          </Button>
        </Stack>

        <Stack spacing={1} sx={{ p: 2, borderRadius: 1.5, bgcolor: 'secondary.light' }}>
          <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 700 }}>Synthetic financial sample</Typography>
          <Typography id="sample-description" variant="body2" color="text.secondary">
            Explore Northstar’s three-page FY2025 report using fictional financial data.
          </Typography>
          <Button variant="outlined" disabled={busy} onClick={onSample}
            aria-describedby="sample-description" sx={{ minHeight: 44 }}>
            Try sample document
          </Button>
        </Stack>

        <Divider />
        <Stack spacing={1}>
          <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 700 }}>Active document</Typography>
          <Stack direction="row" spacing={1} role="status" aria-atomic="true"
            sx={{ alignItems: 'center', color: 'text.secondary', overflowWrap: 'anywhere', minWidth: 0 }}>
            {busy ? <CircularProgress size={18} aria-hidden="true" sx={{ flexShrink: 0 }} />
              : <DescriptionOutlined fontSize="small" aria-hidden="true" sx={{ flexShrink: 0 }} />}
            <Typography variant="body2">
              {hasDocument ? `${state.document.fileName} · ${state.document.pageCount} ${state.document.pageCount === 1 ? 'page' : 'pages'} extracted`
                : busy ? 'Processing PDF…' : 'No document selected'}
            </Typography>
          </Stack>
          {(busy || hasDocument) && (
            <Button onClick={() => { restoreUploadFocus.current = true; onClear(); }}
              sx={{ minHeight: 44, alignSelf: 'flex-start' }}>
              {busy ? 'Cancel upload' : 'Remove document'}
            </Button>
          )}
          {state.status === 'error' && (
            <Alert severity="error" sx={{ overflowWrap: 'anywhere' }}>
              {state.message}
              {state.retry !== undefined && <Button onClick={onRetry} sx={{ minHeight: 44 }}>Retry</Button>}
            </Alert>
          )}
          <Typography variant="caption" color="text.secondary">
            Extracted text and results stay in this tab’s memory. Removing or replacing the document, or refreshing the page, clears them.
          </Typography>
        </Stack>
      </Stack>
    </Paper>
  );
}
