import ArticleOutlined from '@mui/icons-material/ArticleOutlined';
import { Box, Container, Stack, Typography } from '@mui/material';

export function AppHeader() {
  return (
    <Box component="header" sx={{ bgcolor: 'primary.main', color: 'primary.contrastText' }}>
      <Container maxWidth="xl">
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minHeight: 72 }}>
          <Box sx={{ display: 'grid', placeItems: 'center', width: 36, height: 36, border: 1, borderRadius: 1 }}>
            <ArticleOutlined fontSize="small" />
          </Box>
          <Typography sx={{ fontWeight: 700 }}>AI Document Intelligence</Typography>
        </Stack>
      </Container>
    </Box>
  );
}