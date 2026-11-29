import { Box, Button, Chip, Divider, Stack, TextField, Typography } from '@mui/material';
import type { ProcessedDocument } from '@/lib/schemas/document';

export function SourceText({ document, selectedPage, onSelectPage, onReturn }: {
  document: ProcessedDocument;
  selectedPage: number;
  onSelectPage: (page: number) => void;
  onReturn?: () => void;
}) {
  const page = document.pages[selectedPage - 1];
  const size = document.fileSize < 1024
    ? `${document.fileSize} B`
    : `${(document.fileSize / 1024).toFixed(1)} KiB`;
  const metadata = [
    ['File size', size],
    ['Pages', document.pageCount],
    ['Characters', document.characterCount.toLocaleString('en-AU')],
  ];

  return (
    <Stack spacing={2.5} sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={0.5}>
        <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
          <Typography component="h2" variant="h2">Extracted source text</Typography>
          <Chip label="Text extracted" color="success" variant="outlined" size="small" />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{document.fileName}</Typography>
      </Stack>
      <Stack component="dl" direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 4, rowGap: 1, m: 0 }}>
        {metadata.map(([label, value]) => (
          <Box key={label}>
            <Typography component="dt" variant="body2" color="text.secondary">{label}</Typography>
            <Typography component="dd" variant="body1" sx={{ m: 0, fontWeight: 650 }}>{value}</Typography>
          </Box>
        ))}
      </Stack>
      <Divider />
      {onReturn && (
        <Button onClick={onReturn} sx={{ alignSelf: 'flex-start', minHeight: 44 }}>Back to result</Button>
      )}
      <Stack component="nav" aria-label="Source pages" direction="row" useFlexGap
        sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        <Button variant="outlined" disabled={selectedPage === 1} onClick={() => onSelectPage(selectedPage - 1)}
          sx={{ minHeight: 44 }}>Previous</Button>
        <TextField id="source-page-select" select size="small" label="Go to page" value={selectedPage}
          onChange={(event) => onSelectPage(Number(event.target.value))}
          slotProps={{ select: { native: true } }} sx={{ minWidth: 120, '& select': { minHeight: 24 } }}>
          {document.pages.map(({ pageNumber }) => <option key={pageNumber} value={pageNumber}>{pageNumber}</option>)}
        </TextField>
        <Button variant="outlined" disabled={selectedPage === document.pageCount} onClick={() => onSelectPage(selectedPage + 1)}
          sx={{ minHeight: 44 }}>Next</Button>
      </Stack>
      <Box component="section" aria-labelledby="source-page-heading" sx={{ minWidth: 0 }}>
        <Typography component="h3" variant="subtitle2" id="source-page-heading" aria-live="polite"
          sx={{ mb: 1, fontWeight: 700 }}>
          Page {page.pageNumber} of {document.pageCount}
        </Typography>
        <Box key={page.pageNumber} role="region" tabIndex={0} aria-label={`Text from page ${page.pageNumber}`}
          sx={{
            maxHeight: { xs: '55vh', md: '32rem' }, overflow: 'auto', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap',
            border: 1, borderColor: 'divider', borderRadius: 1, p: { xs: 2, sm: 3 }, bgcolor: 'background.default',
            '&:focus-visible': { outline: '2px solid', outlineColor: 'secondary.main' },
          }}>
          <Typography component="div" sx={{ lineHeight: 1.75, maxWidth: '78ch' }}>
            {page.text || 'No extractable text on this page.'}
          </Typography>
        </Box>
      </Box>
    </Stack>
  );
}
