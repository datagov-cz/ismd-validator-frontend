import type { DetailedValidationReportDto } from '@/api/generated';

export interface DownloadItemRowProps {
  data: string | null;
  filename: string;
  mimeType: string;
}

export const handleDownload = ({
  data,
  filename,
  mimeType,
}: DownloadItemRowProps) => {
  if (data == null) {
    console.error(`No data available for download: ${filename}`);
    return;
  }

  const content =
    typeof data === 'string' ? data : JSON.stringify(data, null, 2);

  const blob = new Blob([content], { type: mimeType });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || '';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Give the browser time to start consuming the object URL before releasing it.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const fetchFileFromUrl = async (url: string): Promise<string | null> => {
  try {
    const response = await fetch(url);
    if (!response.ok)
      throw new Error(`Failed to fetch file: ${response.statusText}`);
    return await response.text();
  } catch (error) {
    console.error('Error fetching file from URL:', error);
    return null;
  }
};

export const getFileExtension = (url: string): string => {
  try {
    const pathname = new URL(url).pathname;
    const lastSegment = pathname.split('/').pop() || '';

    const dotIndex = lastSegment.lastIndexOf('.');
    if (dotIndex === -1) {
      return '';
    }

    const extension = lastSegment.substring(dotIndex + 1);

    return extension;
  } catch (error) {
    console.error('Invalid URL:', error);
    return '';
  }
};

export const getFileNameFromUrl = (url: string): string => {
  const encodedFilename = url.substring(url.lastIndexOf('/') + 1);
  const decodedFilename = decodeURIComponent(encodedFilename);
  return decodedFilename.replace(/\.[^/.]+$/, '');
};

export const getMimeType = (extension: string): string => {
  switch (extension) {
    case 'jsonld':
      return 'application/ld+json';
    case 'csv':
      return 'text/csv';
    case 'ttl':
      return 'text/turtle';
    default:
      return 'application/octet-stream';
  }
};

export const prepareDictionaryData = (
  output: unknown,
  format: string,
): string | null => {
  if (!output) return null;

  if (format === 'jsonld' || format === 'json') {
    const jsonData = typeof output === 'string' ? JSON.parse(output) : output;
    return JSON.stringify(jsonData, null, 2);
  }

  if (format === 'ttl') {
    return typeof output === 'string' ? output : String(output);
  }

  return null;
};

interface HandleReportDownloadParams {
  data?: DetailedValidationReportDto;
  filename: string;
  mimeType: string;
}

const normalizeCsvCell = (value?: string): string => {
  const normalized = (value ?? '').normalize('NFC').trim();
  const safeValue =
    normalized && /^[=+\-@\t\r]/.test(normalized)
      ? `'${normalized}`
      : normalized;

  return /[",\r\n]/.test(safeValue)
    ? `"${safeValue.replace(/"/g, '""')}"`
    : safeValue;
};

const getConceptName = (conceptIri: string): string => {
  const splitIndex = Math.max(
    conceptIri.lastIndexOf('/'),
    conceptIri.lastIndexOf('#'),
  );
  return splitIndex >= 0 && splitIndex < conceptIri.length - 1
    ? conceptIri.substring(splitIndex + 1)
    : conceptIri;
};

export const createDetailedValidationReportCsv = (
  report: DetailedValidationReportDto,
): string => {
  const rows: Array<Array<string | undefined>> = [
    [
      'Concept_IRI',
      'Concept_Name',
      'Rule_IRI',
      'Rule_Name',
      'Rule_Description',
      'Severity',
      'Level',
      'Violation_Message',
      'Violating_Value',
    ],
  ];

  Object.entries(report.validation ?? {}).forEach(
    ([conceptIri, conceptValidation]) => {
      const violations = Object.entries(conceptValidation?.violations ?? {});
      if (violations.length === 0) {
        rows.push([
          conceptIri,
          getConceptName(conceptIri),
          '',
          '',
          '',
          '',
          '',
          'No violations found',
          '',
        ]);
        return;
      }

      violations.forEach(([ruleIri, violation]) => {
        rows.push([
          conceptIri,
          getConceptName(conceptIri),
          ruleIri,
          violation?.name,
          violation?.description,
          violation?.severity,
          violation?.level,
          violation?.description,
          violation?.value,
        ]);
      });
    },
  );

  return rows
    .map((row) => row.map(normalizeCsvCell).join(','))
    .join('\n');
};

export const handleReportDownload = ({
  data,
  filename,
  mimeType,
}: HandleReportDownloadParams) => {
  if (!data) return;

  handleDownload({
    data: `\uFEFF${createDetailedValidationReportCsv(data)}`,
    filename,
    mimeType,
  });
};
