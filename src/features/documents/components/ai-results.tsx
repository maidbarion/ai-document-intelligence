import { Alert, Box, Button, CircularProgress, Divider, Stack, Typography } from '@mui/material';
import type { Analysis, Evidence, Usage } from '@/lib/schemas/ai';
import type { AiState } from '../use-document-ai';

export type OpenCitation = (pageNumber: number) => void;

export function Citations({ evidence, onOpen }: { evidence: Evidence[]; onOpen: OpenCitation }) {
  return (
    <Stack component="ul" spacing={1} sx={{ m: 0, p: 0, listStyle: 'none' }}>
      {evidence.map(({ pageNumber, quote }, index) => (
        <Stack key={index} component="li" direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Button variant="outlined" size="small" onClick={() => onOpen(pageNumber)}
            aria-label={`Open source page ${pageNumber}`} sx={{ minHeight: 44, flexShrink: 0 }}>
            Page {pageNumber}
          </Button>
          <Typography component="blockquote" variant="body2" color="text.secondary"
            sx={{ m: 0, overflowWrap: 'anywhere' }}>“{quote}”</Typography>
        </Stack>
      ))}
    </Stack>
  );
}

export function TokenUsage({ usage }: { usage: Usage }) {
  if (!usage) return null;
  return (
    <Typography variant="caption" color="text.secondary">
      Tokens · {usage.inputTokens.toLocaleString('en-AU')} input · {usage.outputTokens.toLocaleString('en-AU')} output
    </Typography>
  );
}

export function AiFeedback({ state, loadingLabel, onRetry, busy }: {
  state: AiState<unknown>;
  loadingLabel: string;
  onRetry: () => void;
  busy: boolean;
}) {
  if (state.status === 'loading') {
    return (
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <CircularProgress size={20} aria-hidden="true" />
        <Typography>{loadingLabel}</Typography>
      </Stack>
    );
  }
  if (state.status !== 'error') return null;
  return (
    <Alert severity="error" action={state.retryable
      ? <Button color="inherit" disabled={busy} onClick={onRetry} sx={{ minHeight: 44 }}>Retry</Button>
      : undefined}>
      {state.message}
    </Alert>
  );
}

export function SummaryResult({ summary, onOpen }: { summary: Analysis['summary']; onOpen: OpenCitation }) {
  const sections = [
    { title: 'Overview', claims: [summary.overview], empty: '' },
    { title: 'Key findings', claims: summary.keyPoints, empty: 'No additional findings were identified.' },
    { title: 'Risks and caveats', claims: summary.risks, empty: 'The analysis did not identify a supported risk or caveat.' },
  ];

  return (
    <Stack spacing={2.5} divider={<Divider />}>
      {sections.map(({ title, claims, empty }) => (
        <Stack key={title} spacing={1.5}>
          <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 700 }}>{title}</Typography>
          {claims.length === 0 && <Typography color="text.secondary">{empty}</Typography>}
          {claims.map(({ text, evidence }, index) => (
            <Stack key={index} spacing={1}>
              <Typography sx={{ overflowWrap: 'anywhere' }}>{text}</Typography>
              <Citations evidence={evidence} onOpen={onOpen} />
            </Stack>
          ))}
        </Stack>
      ))}
    </Stack>
  );
}

export function FinancialFacts({ facts, onOpen }: { facts: Analysis['facts']; onOpen: OpenCitation }) {
  if (facts.length === 0) return <Typography color="text.secondary">The analysis did not identify financial facts with matching source evidence.</Typography>;
  return (
    <Box component="dl" sx={{
      m: 0, display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
    }}>
      {facts.map(({ label, value, unit, evidence }, index) => (
        <Box key={index} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2, minWidth: 0 }}>
          <Typography component="dt" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{label}</Typography>
          <Stack component="dd" spacing={1} sx={{ m: 0 }}>
            <Typography sx={{ overflowWrap: 'anywhere' }}>
              {value}{unit && <Typography component="span" color="text.secondary"> · {unit}</Typography>}
            </Typography>
            <Citations evidence={[evidence]} onOpen={onOpen} />
          </Stack>
        </Box>
      ))}
    </Box>
  );
}
