'use client';

import { useState } from 'react';
import AnalyticsOutlined from '@mui/icons-material/AnalyticsOutlined';
import ListAltOutlined from '@mui/icons-material/ListAltOutlined';
import QuestionAnswerOutlined from '@mui/icons-material/QuestionAnswerOutlined';
import SubjectOutlined from '@mui/icons-material/SubjectOutlined';
import { Box, Paper, Tab, Tabs } from '@mui/material';
import { EmptyState } from '@/components/ui/empty-state';
import { workspaceViews } from '../workspace-views';

type ViewId = (typeof workspaceViews)[number]['id'];

const viewIcons = {
  overview: AnalyticsOutlined,
  'key-information': ListAltOutlined,
  'ask-document': QuestionAnswerOutlined,
  'source-text': SubjectOutlined,
};

export function WorkspaceViews() {
  const [activeView, setActiveView] = useState<ViewId>('overview');

  return (
    <Paper variant="outlined">
      <Tabs
        aria-label="Analysis views"
        value={activeView}
        onChange={(_, value: ViewId) => setActiveView(value)}
        selectionFollowsFocus
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: 'divider', px: 0.5 }}
      >
        {workspaceViews.map(({ id, label }) => (
          <Tab key={id} id={`tab-${id}`} aria-controls={`panel-${id}`} value={id} label={label} sx={{ minHeight: 52, px: { xs: 1.5, sm: 2.5 } }} />
        ))}
      </Tabs>
      {workspaceViews.map(({ id, title, description }) => {
        const Icon = viewIcons[id];
        return (
          <Box key={id} role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={activeView !== id} tabIndex={activeView === id ? 0 : undefined}
            sx={{ '&:focus-visible': { outline: '2px solid', outlineColor: 'secondary.main', outlineOffset: -3 } }}
          >
            {activeView === id && <EmptyState icon={<Icon />} title={title} description={description} />}
          </Box>
        );
      })}
    </Paper>
  );
}