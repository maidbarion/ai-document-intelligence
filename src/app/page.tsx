import { Container } from '@mui/material';
import { AppHeader } from '@/components/layout/app-header';
import { DocumentWorkspace } from '@/features/documents/components/document-workspace';

export default function Home() {
  return (
    <>
      <AppHeader />
      <Container maxWidth="xl" sx={{ py: { xs: 3, md: 5 } }}>
        <DocumentWorkspace />
      </Container>
    </>
  );
}
