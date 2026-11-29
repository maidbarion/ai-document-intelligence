export const workspaceViews = [
  {
    id: 'overview',
    label: 'Overview',
    title: 'No document to analyse',
    description: 'Upload a text-based PDF or try the synthetic sample to view extracted text.',
  },
  {
    id: 'key-information',
    label: 'Key information',
    title: 'Key information is planned',
    description: 'A future release will extract people, organisations, dates, financial amounts, findings and risks.',
  },
  {
    id: 'ask-document',
    label: 'Ask document',
    title: 'Document questions are planned',
    description: 'A future release will support questions grounded in the extracted text.',
  },
  {
    id: 'source-text',
    label: 'Source text',
    title: 'No source text yet',
    description: 'Upload a PDF or try the sample to read its extracted text here.',
  },
] as const;
