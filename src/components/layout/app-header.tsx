import ArticleOutlined from '@mui/icons-material/ArticleOutlined';
import { Box, Container, Stack, Typography } from '@mui/material';

export function AppHeader() {
  return (
    <Box component="header" sx={{ bgcolor: 'primary.main', color: 'primary.contrastText' }}>
      <Box component="a" href="#main-content" sx={{
        position: 'absolute', zIndex: 1, insetInlineStart: 8, top: 8, px: 2, py: 1,
        bgcolor: 'background.paper', color: 'primary.main', borderRadius: 1,
        transform: 'translateY(-200%)', '&:focus': { transform: 'none' },
      }}>
        Skip to workspace
      </Box>
      <Container maxWidth="xl">
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minHeight: { xs: 60, sm: 68 } }}>
          <Box aria-hidden="true" sx={{
            display: 'grid', placeItems: 'center', width: 36, height: 36, flexShrink: 0,
            border: 1, borderRadius: 1,
          }}>
            <ArticleOutlined fontSize="small" />
          </Box>
          <Typography sx={{ fontWeight: 700 }}>AI Document Intelligence</Typography>
        </Stack>
      </Container>
    </Box>
  );
}
