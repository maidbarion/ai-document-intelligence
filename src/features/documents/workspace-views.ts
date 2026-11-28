export const workspaceViews = [
  {
    id: 'overview',
    label: 'Overview',
    title: 'No document to analyse',
    description: 'Document analysis starts with a PDF. Upload and sample processing will be available in a later release.',
  },
  {
    id: 'key-information',
    label: 'Key information',
    title: 'No key information yet',
    description: 'People, organisations, dates, financial amounts, findings and risks will appear here after analysis.',
  },
  {
    id: 'ask-document',
    label: 'Ask document',
    title: 'No document to ask about',
    description: 'Once a document is processed, this view will support questions grounded in its text.',
  },
  {
    id: 'source-text',
    label: 'Source text',
    title: 'No source text yet',
    description: 'Extracted PDF text will appear here with its original page numbers.',
  },
] as const;