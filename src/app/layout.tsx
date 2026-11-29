import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { AppTheme } from '@/theme/app-theme';

const title = 'AI Document Intelligence | Financial PDF Workspace';
const description = 'Extract text from financial PDFs, generate structured summaries and facts, and ask questions with page-linked evidence. Try the synthetic financial report.';

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(productionHost ? `https://${productionHost}` : 'http://localhost:3000'),
  title,
  description,
  openGraph: { title, description, type: 'website', siteName: 'AI Document Intelligence' },
  twitter: { card: 'summary_large_image', title, description },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppRouterCacheProvider>
          <AppTheme>{children}</AppTheme>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
