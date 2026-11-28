import CloudUploadOutlined from '@mui/icons-material/CloudUploadOutlined';
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined';
import { Box, Button, Divider, Paper, Stack, Typography } from '@mui/material';

export function DocumentSidebar() {
  return (
    <Paper component="aside" aria-labelledby="documents-heading" variant="outlined" sx={{ p: 2.5 }}>
      <Stack spacing={2}>
        <Typography id="documents-heading" component="h2" variant="h2">Documents</Typography>
        <Box sx={{ border: 1, borderStyle: 'dashed', borderColor: 'divider', borderRadius: 1, bgcolor: 'background.default', p: 2, textAlign: 'center' }}>
          <CloudUploadOutlined color="secondary" />
          <Button fullWidth disabled aria-describedby="document-availability" sx={{ minHeight: 44 }}>Upload PDF</Button>
          <Typography id="document-availability" variant="body2" color="text.secondary">
            PDF upload and sample processing are unavailable in this release.
          </Typography>
        </Box>
        <Button variant="outlined" disabled aria-describedby="document-availability" sx={{ minHeight: 44 }}>Try sample document</Button>
        <Divider />
        <Typography component="h3" variant="subtitle2">Active document</Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
          <DescriptionOutlined fontSize="small" />
          <Typography variant="body2">No document selected</Typography>
        </Stack>
      </Stack>
    </Paper>
  );
}