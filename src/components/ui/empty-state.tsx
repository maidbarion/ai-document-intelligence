import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';

export function EmptyState({ icon, title, description }: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Stack spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'center', minHeight: { xs: 240, md: 340 }, px: 3, py: 4, textAlign: 'center' }}>
      <Box sx={{ display: 'grid', placeItems: 'center', width: 56, height: 56, borderRadius: 2, color: 'secondary.main', bgcolor: 'secondary.light' }}>
        {icon}
      </Box>
      <Typography component="h2" variant="h2">{title}</Typography>
      <Typography color="text.secondary" sx={{ maxWidth: '44ch' }}>{description}</Typography>
    </Stack>
  );
}