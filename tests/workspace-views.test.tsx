import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DocumentWorkspace } from '@/features/documents/components/document-workspace';
import { SourceText } from '@/features/documents/components/source-text';

describe('document workspace', () => {
  it('exposes four analysis views, with Overview selected and labelled panels', () => {
    const html = renderToStaticMarkup(<DocumentWorkspace />);

    expect(html.match(/role="tab"/g)).toHaveLength(4);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html).toContain('id="tab-overview" aria-controls="panel-overview"');
    expect(html).toContain('id="panel-overview" aria-labelledby="tab-overview" tabindex="0"');
    expect(html.match(/role="tabpanel"[^>]* hidden=""/g)).toHaveLength(3);
    expect(html).toContain('No document to analyse');
  });

  it('renders the upload and sample controls in the idle workspace', () => {
    const html = renderToStaticMarkup(<DocumentWorkspace />);

    expect(html).toContain('type="file"');
    expect(html).toContain('accept=".pdf,application/pdf"');
    expect(html).toContain('Upload PDF');
    expect(html).toContain('Try sample document');
    expect(html).toContain('Synthetic financial sample');
    expect(html).toMatch(/may be inaccurate/);
    expect(html).toMatch(/stay in this tab/);
    expect(html).toContain('No document selected');
  });

  it('renders only the selected page and escapes extracted text', () => {
    const html = renderToStaticMarkup(<SourceText document={{
      id: 'fixture', fileName: 'test.pdf', fileSize: 100, pageCount: 2, characterCount: 26,
      pages: [{ pageNumber: 1, text: 'Page one' }, { pageNumber: 2, text: '<script>hi</script>' }],
    }} selectedPage={2} onSelectPage={() => {}} />);

    expect(html).toContain('Page 2 of 2');
    expect(html).toContain('&lt;script&gt;hi&lt;/script&gt;');
    expect(html).not.toContain('Page one');
  });
});
