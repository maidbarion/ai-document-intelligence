'use client';

import { useState } from 'react';
import { Box, Grid, Stack, Typography } from '@mui/material';
import { useDocumentProcessing } from '../use-document-processing';
import { DocumentSidebar } from './document-sidebar';
import { WorkspaceViews, type ViewId } from './workspace-views';

export function DocumentWorkspace() {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const { state, clear, selectPage, process, upload } = useDocumentProcessing(() => setActiveView('source-text'));

  return (
    <Stack component="main" id="main-content" tabIndex={-1} spacing={{ xs: 3, md: 4 }}>
      <Box>
        <Typography component="h1" variant="h1" gutterBottom>Document analysis workspace</Typography>
        <Typography color="text.secondary" sx={{ maxWidth: '64ch', lineHeight: 1.65 }}>
          Upload a financial PDF to read the extracted text, generate a summary and structured financial facts,
          or ask questions with answers linked to source pages.
        </Typography>
      </Box>
      <Grid container spacing={{ xs: 2.5, md: 3 }}>
        <Grid size={{ xs: 12, md: 4, lg: 3 }} sx={{ minWidth: 0 }}>
          <DocumentSidebar state={state} onUpload={upload} onSample={() => void process('sample')}
            onClear={() => { clear(); setActiveView('overview'); }} onRetry={() => {
              if (state.status === 'error' && state.retry !== undefined) void process(state.retry);
            }} />
        </Grid>
        <Grid size={{ xs: 12, md: 8, lg: 9 }} sx={{ minWidth: 0 }}>
          <WorkspaceViews key={state.status === 'success' ? state.document.id : 'no-document'}
            activeView={activeView} onViewChange={setActiveView} state={state} onSelectPage={selectPage} />
        </Grid>
      </Grid>
      <Typography component="p" variant="body2" color="text.secondary" sx={{ maxWidth: '74ch' }}>
        AI outputs may be inaccurate and do not constitute professional financial advice.
        Check the source pages before relying on a result.
      </Typography>
    </Stack>
  );
}
