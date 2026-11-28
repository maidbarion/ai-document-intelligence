import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorkspaceViews } from '../src/features/documents/components/workspace-views';
import { DocumentSidebar } from '../src/features/documents/components/document-sidebar';

describe('document workspace foundation', () => {
  it('exposes four analysis views, with Overview selected and labelled panels', () => {
    const html = renderToStaticMarkup(<WorkspaceViews />);

    expect(html.match(/role="tab"/g)).toHaveLength(4);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html).toContain('id="tab-overview" aria-controls="panel-overview"');
    expect(html).toContain('id="panel-overview" aria-labelledby="tab-overview" tabindex="0"');
    expect(html.match(/role="tabpanel"[^>]* hidden=""/g)).toHaveLength(3);
    expect(html).toContain('No document to analyse');
  });

  it('disables both unavailable document actions', () => {
    const html = renderToStaticMarkup(<DocumentSidebar />);

    expect(html.match(/<button[^>]* disabled=""/g)).toHaveLength(2);
    expect(html).toContain('Upload PDF');
    expect(html).toContain('Try sample document');
    expect(html).toContain('No document selected');
  });
});