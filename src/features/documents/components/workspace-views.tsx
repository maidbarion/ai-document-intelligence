'use client';

import AnalyticsOutlined from '@mui/icons-material/AnalyticsOutlined';
import ListAltOutlined from '@mui/icons-material/ListAltOutlined';
import QuestionAnswerOutlined from '@mui/icons-material/QuestionAnswerOutlined';
import SubjectOutlined from '@mui/icons-material/SubjectOutlined';
import { Box, Paper, Tab, Tabs } from '@mui/material';
import { EmptyState } from '@/components/ui/empty-state';
import type { DocumentState } from '../use-document-processing';
import { workspaceViews } from '../workspace-views';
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
  return (
    <Paper variant="outlined">
      <Tabs aria-label="Analysis views" value={activeView}
        onChange={(_, value: ViewId) => onViewChange(value)} selectionFollowsFocus
        variant="scrollable" scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: 'divider', px: 0.5 }}>
        {workspaceViews.map(({ id, label }) => (
          <Tab key={id} id={`tab-${id}`} aria-controls={`panel-${id}`} value={id} label={label}
            sx={{ minHeight: 52, px: { xs: 1.5, sm: 2.5 } }} />
        ))}
      </Tabs>
      {workspaceViews.map(({ id, title, description }) => {
        const Icon = viewIcons[id];
        const active = activeView === id;
        const isDocumentView = id === 'overview' || id === 'source-text';
        return (
          <Box key={id} role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`}
            hidden={!active} tabIndex={active ? 0 : undefined}
            sx={{ '&:focus-visible': { outline: '2px solid', outlineColor: 'secondary.main', outlineOffset: -3 } }}>
            {active && (
              id === 'source-text' && state.status === 'success' ? (
                <SourceText document={state.document} selectedPage={state.selectedPage} onSelectPage={onSelectPage} />
              ) : (
                <EmptyState icon={<Icon />}
                  title={isDocumentView && state.status === 'processing' ? 'Extracting PDF text…'
                    : id === 'overview' && state.status === 'success' ? 'Document ready' : title}
                  description={isDocumentView && state.status === 'processing' ? 'Pages will appear when extraction is complete.'
                    : id === 'overview' && state.status === 'success' ? 'Open Source text to read the extracted pages. Executive summaries are planned.'
                      : description} />
              )
            )}
          </Box>
        );
      })}
    </Paper>
  );
}
