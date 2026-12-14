import axios from 'axios';

import type { ConversionResponseDto } from '@/api/generated';

export const ConformanceIssueKind = {
  VALUE_DROPPED: 'VALUE_DROPPED',
  CONCEPT_EXCLUDED: 'CONCEPT_EXCLUDED',
  REFERENCE_REMOVED: 'REFERENCE_REMOVED',
  EXTERNAL_CONCEPT: 'EXTERNAL_CONCEPT',
  VOCABULARY_INVALID: 'VOCABULARY_INVALID',
} as const;

export type ConformanceIssueKindValue =
  (typeof ConformanceIssueKind)[keyof typeof ConformanceIssueKind];

export interface ConformanceIssueDto {
  kind?: ConformanceIssueKindValue;
  conceptIri?: string;
  location?: string;
  message?: string;
}

export type ConversionResultDto = ConversionResponseDto & {
  conformanceIssues?: ConformanceIssueDto[];
};

export interface OfnConformanceFailure {
  errorCode: string;
  message: string;
  data: {
    vocabularyIri: string;
    issues: ConformanceIssueDto[];
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export const getOfnConformanceFailure = (
  error: unknown,
): OfnConformanceFailure | undefined => {
  const body = axios.isAxiosError(error)
    ? error.response?.data
    : (error as { response?: { data?: unknown } } | null)?.response?.data;

  if (
    !isRecord(body) ||
    body.errorCode !== 'VOCABULARY_OFN_NONCONFORMANT' ||
    typeof body.message !== 'string' ||
    !isRecord(body.data) ||
    typeof body.data.vocabularyIri !== 'string' ||
    !Array.isArray(body.data.issues)
  ) {
    return undefined;
  }

  return body as unknown as OfnConformanceFailure;
};
