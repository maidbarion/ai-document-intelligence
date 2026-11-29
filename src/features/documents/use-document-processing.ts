'use client';

import { useEffect, useRef, useState } from 'react';
import { documentProcessingResponseSchema, type ProcessedDocument } from '@/lib/schemas/document';
import { uploadErrors, validatePdfFile } from '@/lib/schemas/pdf-upload';

type UploadSource = File | 'sample';
export type DocumentState =
  | { status: 'idle' }
  | { status: 'processing' }
  | { status: 'success'; document: ProcessedDocument; selectedPage: number }
  | { status: 'error'; message: string; retry?: UploadSource };

const sampleName = 'northstar-fy2025.pdf';

export function useDocumentProcessing(onSuccess: () => void) {
  const [state, setState] = useState<DocumentState>({ status: 'idle' });
  const currentRequest = useRef<AbortController | null>(null);

  useEffect(() => () => currentRequest.current?.abort(), []);

  function clear() {
    currentRequest.current?.abort();
    currentRequest.current = null;
    setState({ status: 'idle' });
  }

  function selectPage(pageNumber: number) {
    setState((previous) => previous.status === 'success' && pageNumber >= 1 &&
      pageNumber <= previous.document.pageCount ? { ...previous, selectedPage: pageNumber } : previous);
  }

  async function process(source: UploadSource) {
    if (currentRequest.current) return;
    if (source !== 'sample') {
      const issue = validatePdfFile(source);
      if (issue) {
        setState({ status: 'error', message: uploadErrors[issue] });
        return;
      }
    }

    const controller = new AbortController();
    const { signal } = controller;
    currentRequest.current = controller;
    setState({ status: 'processing' });

    try {
      let file: File;
      if (source === 'sample') {
        const sample = await fetch(`/samples/${sampleName}`, { signal });
        if (!sample.ok) throw new Error('Sample unavailable');
        file = new File([await sample.blob()], sampleName, { type: 'application/pdf' });
      } else {
        file = source;
      }

      const body = new FormData();
      body.set('file', file);
      const response = await fetch('/api/documents/process', { method: 'POST', body, signal });
      const data = documentProcessingResponseSchema.safeParse(await response.json().catch(() => null));
      if (signal.aborted) return;
      if (!data.success || response.ok !== data.data.success) {
        if (response.status === 429) {
          setState({ status: 'error', message: 'Too many uploads. Wait a moment and retry.', retry: source });
          return;
        }
        if (response.status === 413) {
          setState({ status: 'error', message: 'The upload exceeds the request limit. Choose a smaller PDF.' });
          return;
        }
        throw new Error('Unexpected processing response');
      }

      if (data.data.success) {
        setState({ status: 'success', document: data.data.document, selectedPage: 1 });
        onSuccess();
      } else {
        const { message, code } = data.data.error;
        setState({ status: 'error', message, retry: code === 'PROCESSING_FAILED' ? source : undefined });
      }
    } catch {
      if (!signal.aborted) {
        setState({
          status: 'error',
          message: source === 'sample'
            ? 'The sample could not be processed. Try again.'
            : 'Could not reach the document processor or read its response. Try again.',
          retry: source,
        });
      }
    } finally {
      if (currentRequest.current === controller) currentRequest.current = null;
    }
  }

  function upload(files: FileList) {
    if (currentRequest.current || files.length === 0) return;
    if (files.length !== 1) {
      setState({ status: 'error', message: 'Choose or drop one PDF at a time.' });
      return;
    }
    void process(files[0]);
  }

  return { state, clear, selectPage, process, upload };
}
