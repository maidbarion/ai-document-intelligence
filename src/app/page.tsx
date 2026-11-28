import { Box, Container, Grid, Typography } from '@mui/material';
import { AppHeader } from '@/components/layout/app-header';
import { DocumentSidebar } from '@/features/documents/components/document-sidebar';
import { WorkspaceViews } from '@/features/documents/components/workspace-views';

export default function Home() {
  return (
    <>
      <AppHeader />
      <Container maxWidth="xl" sx={{ py: { xs: 3, md: 5 } }}>
        <Grid container spacing={{ xs: 3, md: 4 }}>
          <Grid size={{ xs: 12, md: 3 }} sx={{ minWidth: 0 }}>
            <DocumentSidebar />
          </Grid>
          <Grid component="main" size={{ xs: 12, md: 9 }} sx={{ minWidth: 0 }}>
            <Box sx={{ mb: 3 }}>
              <Typography component="h1" variant="h1" gutterBottom>Document analysis</Typography>
              <Typography color="text.secondary">
                Review a summary, find key information, ask questions and inspect source text.
              </Typography>
            </Box>
            <WorkspaceViews />
          </Grid>
        </Grid>
      </Container>
    </>
  );
}