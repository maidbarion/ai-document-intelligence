import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import { MAX_QUESTION_LENGTH } from '@/lib/schemas/ai';
import type { useDocumentAi } from '../use-document-ai';
import { AiFeedback, Citations, FinancialFacts, SummaryResult, TokenUsage, type OpenCitation } from './ai-results';

type Props = { ai: ReturnType<typeof useDocumentAi>; onOpen: OpenCitation };

export function AnalysisPanel({ ai, onOpen, facts }: Props & { facts: boolean }) {
  const { analysis } = ai;
  return (
    <Stack spacing={2} sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h2" component="h2">{facts ? 'Financial facts' : 'Document summary'}</Typography>
      {analysis.status === 'idle' && (
        <Typography color="text.secondary">Select Analyze document to generate a summary and extract financial facts.</Typography>
      )}
      <AiFeedback state={analysis} loadingLabel="Analysing document…" onRetry={() => void ai.analyze()} busy={ai.busy} />
      {analysis.status === 'success' && (
        <>
          <Typography variant="body2" color="text.secondary">
            Open a cited page to check the matching passage and review the AI interpretation.
          </Typography>
          {facts ? <FinancialFacts facts={analysis.result.facts} onOpen={onOpen} />
            : <SummaryResult summary={analysis.result.summary} onOpen={onOpen} />}
          <TokenUsage usage={analysis.usage} />
        </>
      )}
    </Stack>
  );
}

export function QuestionPanel({ ai, onOpen }: Props) {
  const { answer, question, submittedQuestion } = ai;
  const query = question.trim();
  const canAsk = ai.ready && !ai.busy && query.length > 0 && query.length <= MAX_QUESTION_LENGTH &&
    (answer.status !== 'success' || query !== submittedQuestion);

  return (
    <Stack spacing={2} sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h2" component="h2">Ask the document</Typography>
      <Stack component="form" spacing={1.5} onSubmit={(event) => {
        event.preventDefault();
        if (canAsk) void ai.ask();
      }}>
        <TextField label="Question" value={question} onChange={(event) => ai.setQuestion(event.target.value)}
          multiline minRows={2} fullWidth disabled={ai.busy} slotProps={{ htmlInput: { maxLength: MAX_QUESTION_LENGTH } }}
          helperText="For example, what was the reported revenue?" />
        <Button type="submit" variant="contained" disabled={!canAsk} sx={{ alignSelf: 'flex-start', minHeight: 44 }}>
          Ask question
        </Button>
      </Stack>
      <AiFeedback state={answer} loadingLabel="Reading the document for an answer…"
        onRetry={() => void ai.ask(submittedQuestion)} busy={ai.busy} />
      {answer.status === 'success' && (
        <Stack component="section" aria-labelledby="question-result-heading" spacing={1.5} sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
          <Typography id="question-result-heading" component="h3" variant="subtitle1" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
            {submittedQuestion}
          </Typography>
          {answer.result.outcome === 'insufficient_evidence' ? (
            <Alert severity="info">The document does not contain sufficient information to answer this question. Try a more specific question about the source text.</Alert>
          ) : (
            <>
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{answer.result.answer}</Typography>
              <Citations evidence={answer.result.sources} onOpen={onOpen} />
            </>
          )}
          <TokenUsage usage={answer.usage} />
        </Stack>
      )}
    </Stack>
  );
}
