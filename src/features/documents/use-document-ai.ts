'use client';

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { z } from 'zod';
import {
  aiStatusSchema, analysisResponseSchema, questionResponseSchema, MAX_QUESTION_LENGTH,
  type AiStatus, type Analysis, type QuestionResult, type Usage,
} from '@/lib/schemas/ai';
import type { ProcessedDocument } from '@/lib/schemas/document';

type Failure = { status: 'error'; message: string; retryable: boolean };
type Success<T> = { status: 'success'; result: T; usage: Usage };
export type AiState<T> = { status: 'idle' } | { status: 'loading' } | Failure | Success<T>;
type ApiResult<T> =
  | { success: true; result: T; usage: Usage }
  | { success: false; error: { message: string; retryable: boolean } };

const unavailable = 'AI availability could not be checked. Reload the page to try again.';

export function useDocumentAi(document: ProcessedDocument | null) {
  const [availability, setAvailability] = useState<AiStatus | null>(null);
  const [analysis, setAnalysis] = useState<AiState<Analysis>>({ status: 'idle' });
  const [answer, setAnswer] = useState<AiState<QuestionResult>>({ status: 'idle' });
  const [question, setQuestion] = useState('');
  const [submittedQuestion, setSubmittedQuestion] = useState('');
  const currentRequest = useRef<AbortController | null>(null);
  const hasDocument = document !== null;

  useEffect(() => {
    if (!hasDocument) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function checkAvailability() {
      try {
        const response = await fetch('/api/analyze', { signal });
        if (!response.ok) throw new Error('Availability request failed');
        const status = aiStatusSchema.parse(await response.json());
        if (!signal.aborted) setAvailability(status);
      } catch {
        if (!signal.aborted) setAvailability({ available: false, message: unavailable });
      }
    }
    void checkAvailability();
    return () => {
      controller.abort();
      currentRequest.current?.abort();
      currentRequest.current = null;
    };
  }, [hasDocument]);

  const blockedMessage = availability?.available === false ? availability.message
    : document && availability?.available && document.characterCount > availability.maxCharacters
      ? `This document exceeds the ${availability.maxCharacters.toLocaleString('en-AU')}-character AI limit. Upload a shorter PDF.`
      : null;
  const ready = Boolean(availability?.available && !blockedMessage);
  const busy = analysis.status === 'loading' || answer.status === 'loading';

  async function submit<T>(
    url: string,
    schema: z.ZodType<ApiResult<T>>,
    setResult: Dispatch<SetStateAction<AiState<T>>>,
    query?: string,
  ) {
    if (!document || !ready || currentRequest.current) return;
    const controller = new AbortController();
    currentRequest.current = controller;
    setResult({ status: 'loading' });
    if (query !== undefined) setSubmittedQuestion(query);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document, ...(query === undefined ? {} : { question: query }) }),
        signal: controller.signal,
      });
      const data = schema.safeParse(await response.json().catch(() => null));
      if (currentRequest.current !== controller) return;
      if (!data.success || data.data.success !== response.ok) {
        if (response.status === 429) {
          setResult({ status: 'error', message: 'Too many AI requests. Wait a moment and retry.', retryable: true });
          return;
        }
        throw new Error('Unexpected AI response');
      }
      if (data.data.success) {
        setResult({ status: 'success', result: data.data.result, usage: data.data.usage });
      } else {
        setResult({ status: 'error', message: data.data.error.message, retryable: data.data.error.retryable });
      }
    } catch {
      if (currentRequest.current === controller) {
        setResult({ status: 'error', message: 'Could not reach the AI service or read its response. Please retry.', retryable: true });
      }
    } finally {
      if (currentRequest.current === controller) currentRequest.current = null;
    }
  }

  function analyze() {
    if (analysis.status === 'success') return;
    return submit('/api/analyze', analysisResponseSchema, setAnalysis);
  }

  function ask(value = question) {
    const query = value.trim();
    if (!query || query.length > MAX_QUESTION_LENGTH) return;
    if (answer.status === 'success' && query === submittedQuestion) return;
    return submit('/api/ask', questionResponseSchema, setAnswer, query);
  }

  return { availability, blockedMessage, ready, busy, analysis, answer, question, setQuestion, submittedQuestion, analyze, ask };
}
