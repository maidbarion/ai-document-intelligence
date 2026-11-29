'use client';

import { useRef, useState } from 'react';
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

const visuallyHidden = { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)' };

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
  const focusResultTab = useRef<ViewId | null>(null);
  const [citationOrigin, setCitationOrigin] = useState<ViewId | null>(null);

  function openCitation(pageNumber: number) {
    setCitationOrigin(activeView);
    focusSource.current = true;
    onSelectPage(pageNumber);
    onViewChange('source-text');
  }

  function returnToResult() {
    if (!citationOrigin) return;
    focusResultTab.current = citationOrigin;
    onViewChange(citationOrigin);
    setCitationOrigin(null);
  }

  function panel(view: (typeof workspaceViews)[number]) {
    const { id, title, description } = view;
    if (state.status === 'success') {
      if (id === 'source-text') {
        return <SourceText document={state.document} selectedPage={state.selectedPage} onSelectPage={onSelectPage}
          onReturn={citationOrigin ? returnToResult : undefined} />;
      }
      if (id === 'ask-document') return <QuestionPanel ai={ai} onOpen={openCitation} />;
      return <AnalysisPanel ai={ai} onOpen={openCitation} facts={id === 'key-information'} />;
    }
    const Icon = viewIcons[id];
    return (
      <EmptyState icon={<Icon />}
        title={state.status === 'processing' ? 'Extracting PDF text…' : title}
        description={state.status === 'processing' ? 'The source pages will open when extraction is complete.' : description} />
    );
  }

  const analysisStatus = ai.analysis.status === 'loading' ? 'Analysing document.'
    : ai.analysis.status === 'success' ? 'Summary and financial facts ready.' : '';
  const answerStatus = ai.answer.status === 'loading' ? 'Reading the document for an answer.'
    : ai.answer.status === 'success'
      ? ai.answer.result.outcome === 'insufficient_evidence' ? 'No supported answer found.' : 'Answer ready.'
      : '';

  return (
    <Paper variant="outlined" sx={{ minWidth: 0 }}>
      <Box role="status" aria-atomic="true" sx={visuallyHidden}>{analysisStatus}</Box>
      <Box role="status" aria-atomic="true" sx={visuallyHidden}>{answerStatus}</Box>
      {document && (
        <Stack spacing={1.5} sx={{ p: { xs: 2, sm: 3 }, borderBottom: 1, borderColor: 'divider' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} useFlexGap sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, gap: 1.5 }}>
            <Button variant="contained" onClick={() => {
              onViewChange('overview');
              void ai.analyze();
            }} disabled={!ai.ready || ai.busy || ai.analysis.status === 'success'} sx={{ minHeight: 44, flexShrink: 0 }}>
              {ai.analysis.status === 'success' ? 'Analysis ready' : 'Analyze document'}
            </Button>
            <Typography variant="body2" color="text.secondary">
              AI actions send the extracted text and any question to OpenAI.
            </Typography>
          </Stack>
          {ai.availability === null && <Typography role="status" variant="body2">Checking AI availability…</Typography>}
          {ai.blockedMessage && <Alert severity="info">{ai.blockedMessage}</Alert>}
        </Stack>
      )}
      <Tabs aria-label="Analysis views" value={activeView}
        onChange={(_, value: ViewId) => { onViewChange(value); setCitationOrigin(null); }} selectionFollowsFocus
        variant="scrollable" scrollButtons="auto"
        sx={{
          borderBottom: 1, borderColor: 'divider', px: 0.5,
          '& .MuiTabs-list': { display: { xs: 'grid', sm: 'flex' }, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
          '& .MuiTabs-indicator': { display: { xs: 'none', sm: 'block' } },
        }}>
        {workspaceViews.map(({ id, label }) => (
          <Tab key={id} id={`tab-${id}`} aria-controls={`panel-${id}`} value={id} label={label}
            ref={activeView === id ? (node: HTMLElement | null) => {
              if (node && focusResultTab.current === id) {
                focusResultTab.current = null;
                node.focus();
              }
            } : undefined}
            sx={{
              minHeight: 48, minWidth: 0, px: { xs: 1.5, sm: 2.5 },
              borderBottom: { xs: 2, sm: 0 }, borderColor: 'transparent',
              '&.Mui-selected': { borderColor: 'primary.main' },
            }} />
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
