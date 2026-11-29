import { Box, Button, Chip, Divider, Stack, Typography } from '@mui/material';
import type { ProcessedDocument } from '@/lib/schemas/document';

export function SourceText({ document, selectedPage, onSelectPage }: {
  document: ProcessedDocument;
  selectedPage: number;
  onSelectPage: (page: number) => void;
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
      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
        <Typography component="h2" variant="h2" sx={{ overflowWrap: 'anywhere' }}>{document.fileName}</Typography>
        <Chip label="Text extracted" color="success" variant="outlined" size="small" />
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
      <Stack component="nav" aria-label="Source pages" direction="row" useFlexGap
        sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        <Button variant="outlined" disabled={selectedPage === 1} onClick={() => onSelectPage(selectedPage - 1)}
          sx={{ minHeight: 44 }}>Previous</Button>
        <Typography component="h3" variant="subtitle2" id="source-page-heading" aria-live="polite">
          Page {page.pageNumber} of {document.pageCount}
        </Typography>
        <Button variant="outlined" disabled={selectedPage === document.pageCount} onClick={() => onSelectPage(selectedPage + 1)}
          sx={{ minHeight: 44 }}>Next</Button>
      </Stack>
      <Box key={page.pageNumber} component="section" tabIndex={0} aria-labelledby="source-page-heading"
        sx={{
          maxHeight: '28rem', overflow: 'auto', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap',
          border: 1, borderColor: 'divider', borderRadius: 1, p: { xs: 2, sm: 3 }, bgcolor: 'background.default',
          '&:focus-visible': { outline: '2px solid', outlineColor: 'secondary.main' },
        }}>
        <Typography component="div" sx={{ lineHeight: 1.75 }}>
          {page.text || 'No extractable text on this page.'}
        </Typography>
      </Box>
    </Stack>
  );
}
