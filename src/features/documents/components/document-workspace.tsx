'use client';

import { useState } from 'react';
import { Box, Grid, Typography } from '@mui/material';
import { useDocumentProcessing } from '../use-document-processing';
import { DocumentSidebar } from './document-sidebar';
import { WorkspaceViews, type ViewId } from './workspace-views';

export function DocumentWorkspace() {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const { state, clear, selectPage, process, upload } = useDocumentProcessing(() => setActiveView('source-text'));

  return (
    <Grid container spacing={{ xs: 3, md: 4 }}>
      <Grid size={{ xs: 12, md: 3 }} sx={{ minWidth: 0 }}>
        <DocumentSidebar state={state} onUpload={upload} onSample={() => void process('sample')}
          onClear={clear} onRetry={() => {
            if (state.status === 'error' && state.retry !== undefined) void process(state.retry);
          }} />
      </Grid>
      <Grid component="main" size={{ xs: 12, md: 9 }} sx={{ minWidth: 0 }}>
        <Box sx={{ mb: 3 }}>
          <Typography component="h1" variant="h1" gutterBottom>Document analysis</Typography>
          <Typography color="text.secondary">
            Upload a PDF or try the sample to inspect source text, generate an analysis or ask a question.
          </Typography>
        </Box>
        <WorkspaceViews key={state.status === 'success' ? state.document.id : 'no-document'} activeView={activeView} onViewChange={setActiveView} state={state} onSelectPage={selectPage} />
      </Grid>
    </Grid>
  );
}
