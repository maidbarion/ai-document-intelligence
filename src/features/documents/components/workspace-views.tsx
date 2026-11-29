'use client';

import { useRef } from 'react';
import AnalyticsOutlined from '@mui/icons-material/AnalyticsOutlined';
import ListAltOutlined from '@mui/icons-material/ListAltOutlined';
import QuestionAnswerOutlined from '@mui/icons-material/QuestionAnswerOutlined';
import SubjectOutlined from '@mui/icons-material/SubjectOutlined';
import { Alert, Box, Button, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import { EmptyState } from '@/components/ui/empty-state';
import { useDocumentAi } from '../use-document-ai';
import type { DocumentState } from '../use-document-processing';
import { workspaceViews } from '../workspace-views';
import { AnalysisPanel, QuestionPanel } from './ai-panels';
import { SourceText } from './source-text';

export type ViewId = (typeof workspaceViews)[number]['id'];

const viewIcons = {
  overview: AnalyticsOutlined,
  'key-information': ListAltOutlined,
  'ask-document': QuestionAnswerOutlined,
  'source-text': SubjectOutlined,
};

export function WorkspaceViews({ activeView, onViewChange, state, onSelectPage }: {
  activeView: ViewId;
  onViewChange: (view: ViewId) => void;
  state: DocumentState;
  onSelectPage: (page: number) => void;
}) {
  const document = state.status === 'success' ? state.document : null;
  const ai = useDocumentAi(document);
  const focusSource = useRef(false);

  function openCitation(pageNumber: number) {
    focusSource.current = true;
    onSelectPage(pageNumber);
    onViewChange('source-text');
  }

  function panel(view: (typeof workspaceViews)[number]) {
    const { id, title, description } = view;
    if (state.status === 'success') {
      if (id === 'source-text') {
        return <SourceText document={state.document} selectedPage={state.selectedPage} onSelectPage={onSelectPage} />;
      }
      if (id === 'ask-document') return <QuestionPanel ai={ai} onOpen={openCitation} />;
      return <AnalysisPanel ai={ai} onOpen={openCitation} facts={id === 'key-information'} />;
    }
    const Icon = viewIcons[id];
    return (
      <EmptyState icon={<Icon />}
        title={state.status === 'processing' ? 'Extracting PDF text…' : title}
        description={state.status === 'processing' ? 'Pages will appear when extraction is complete.' : description} />
    );
  }

  return (
    <Paper variant="outlined">
      {document && (
        <Stack spacing={1.5} sx={{ p: { xs: 2, sm: 3 }, borderBottom: 1, borderColor: 'divider' }}>
          <Stack direction="row" useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
            <Button variant="contained" onClick={() => {
              onViewChange('overview');
              void ai.analyze();
            }} disabled={!ai.ready || ai.busy || ai.analysis.status === 'success'} sx={{ minHeight: 44 }}>
              {ai.analysis.status === 'success' ? 'Analysis ready' : 'Analyze document'}
            </Button>
            <Typography variant="body2" color="text.secondary">
              AI actions send extracted text and any question to OpenAI.
            </Typography>
          </Stack>
          {ai.availability === null && <Typography role="status" variant="body2">Checking AI availability…</Typography>}
          {ai.blockedMessage && <Alert severity="info">{ai.blockedMessage}</Alert>}
        </Stack>
      )}
      <Tabs aria-label="Analysis views" value={activeView}
        onChange={(_, value: ViewId) => onViewChange(value)} selectionFollowsFocus
        variant="scrollable" scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: 'divider', px: 0.5 }}>
        {workspaceViews.map(({ id, label }) => (
          <Tab key={id} id={`tab-${id}`} aria-controls={`panel-${id}`} value={id} label={label}
            sx={{ minHeight: 52, px: { xs: 1.5, sm: 2.5 } }} />
        ))}
      </Tabs>
      {workspaceViews.map((view) => {
        const { id } = view;
        const active = activeView === id;
        return (
          <Box key={id} role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`}
            hidden={!active} tabIndex={active ? 0 : undefined}
            ref={id === 'source-text' && active ? (node: HTMLDivElement | null) => {
              if (node && focusSource.current) {
                focusSource.current = false;
                node.focus();
              }
            } : undefined}
            sx={{ '&:focus-visible': { outline: '2px solid', outlineColor: 'secondary.main', outlineOffset: -3 } }}>
            {active && panel(view)}
          </Box>
        );
      })}
    </Paper>
  );
}
