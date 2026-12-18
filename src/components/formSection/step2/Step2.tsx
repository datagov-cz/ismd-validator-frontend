import { useEffect, useState } from 'react';
import { GovButton, GovWizardItem } from '@gov-design-system-ce/react';
import { useMutation } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { useTranslations } from 'next-intl';

import type { ApiResponseDtoConversionResponseDto } from '@/api/generated';
import { axiosInstance } from '@/axios-instance';
import { OUTPUT_FORMAT } from '@/lib/constants';
import { getFileNameFromUrl } from '@/lib/downloadUtils';
import type {
  ConversionResultDto,
  OfnConformanceFailure,
} from '@/lib/ofnConformance';
import { getOfnConformanceFailure, isRecord } from '@/lib/ofnConformance';
import { useFormStore } from '@/store/formStore';

import { ErrorInfobar } from './ErrorInfobar';
import { WarningInfobar } from './WarningInfobar';

type ConversionEnvelope = ApiResponseDtoConversionResponseDto;
type ConversionApiError = AxiosError<unknown>;
type ConversionRequest = {
  endpoint: '/api/converter/convert' | '/api/converter/ssp/convert';
  formData: FormData;
};

/** The backend's own message from an error envelope; it already names any duplicate concepts. */
const getBackendErrorMessage = (body: unknown): string | undefined =>
  isRecord(body) && typeof body.message === 'string' && body.message
    ? body.message
    : undefined;

export const Step2 = () => {
  const t = useTranslations('Home.FormSection.Step2');

  const files = useFormStore((state) => state.files);
  const formUrl = useFormStore((state) => state.url);
  const sspDictionary = useFormStore((state) => state.sspDictionary);
  const fileError = useFormStore((state) => state.fileError);
  const urlError = useFormStore((state) => state.urlError);
  const typeOfConversion = useFormStore((state) => state.typeOfConversion);

  const formFile = files.length === 1 ? files[0] : undefined;

  const [conversionError, setConversionError] = useState<string>();
  const [ofnFailure, setOfnFailure] = useState<OfnConformanceFailure>();

  const setDictionaryStatus = useFormStore(
    (state) => state.setDictionaryStatus,
  );
  const setConversionResponse = useFormStore(
    (state) => state.setConversionResponse,
  );
  const setDictionaryName = useFormStore((state) => state.setDictionaryName);

  const showWarningBar = useFormStore((state) => state.showWarningBar);
  const setShowWarningBar = useFormStore((state) => state.setShowWarningBar);

  const convertMutation = useMutation<
    ConversionEnvelope,
    ConversionApiError,
    ConversionRequest
  >({
    mutationFn: ({ endpoint, formData }) =>
      axiosInstance<ConversionEnvelope>({
        url: endpoint,
        method: 'POST',
        data: formData,
      }),
  });

  const handleConvert = () => {
    setShowWarningBar(false);
    setConversionError(undefined);
    setOfnFailure(undefined);

    const includeDetailedReport =
      process.env.NEXT_PUBLIC_INCLUDE_DETAILED_REPORT === 'true';

    const showError = (errorMessage: string) => {
      setConversionError(errorMessage);
      setDictionaryStatus({ status: 'Error', message: errorMessage });
    };

    const onError = (error: ConversionApiError) => {
      const conformanceFailure = getOfnConformanceFailure(error);
      const errorMessage =
        conformanceFailure?.message ||
        getBackendErrorMessage(error.response?.data) ||
        t('ConversionUknownError');
      console.error('Error converting file:', errorMessage);
      setOfnFailure(conformanceFailure);
      showError(errorMessage);
    };

    // A 2xx body is the backend envelope; anything else (e.g. an HTML page) is not a result.
    const onSuccess = (body: ConversionEnvelope) => {
      const response: ConversionResultDto | undefined =
        isRecord(body) && body.success !== false
          ? (body as ConversionEnvelope).data
          : undefined;

      if (response) {
        const hasNonInformativeGroup =
          response.validationResults?.severityGroups?.some(
            (group) => group.severity?.toLowerCase() !== 'informace',
          );
        const ontologyNames = response.validationReport?.ontology?.name;
        const ontologyName =
          ontologyNames?.cs ||
          ontologyNames?.en ||
          Object.values(ontologyNames ?? {}).find(Boolean);

        if (ontologyName) {
          setDictionaryName(ontologyName);
        }

        setDictionaryStatus({
          status: hasNonInformativeGroup ? 'Warning' : 'Success',
          message: 'File converted successfully',
        });
        setConversionResponse(response);
      } else {
        const errorMessage =
          getBackendErrorMessage(body) || t('ConversionUknownError');
        console.error('Unexpected conversion response', body);
        showError(errorMessage);
      }
    };

    const commonParams = {
      output: OUTPUT_FORMAT,
      includeDetailedReport,
    };

    const formData = new FormData();
    formData.append('output', commonParams.output);
    if (commonParams.includeDetailedReport) {
      formData.append('includeDetailedReport', 'true');
    }

    switch (typeOfConversion) {
      case 'file':
        if (!formFile) return;
        setDictionaryName(formFile.name.split('.')[0]);
        formData.append('file', formFile);
        convertMutation.mutate(
          { endpoint: '/api/converter/convert', formData },
          { onError, onSuccess },
        );
        break;
      case 'url':
        if (!formUrl) return;
        setDictionaryName(getFileNameFromUrl(formUrl));
        formData.append('fileUrl', formUrl);
        convertMutation.mutate(
          { endpoint: '/api/converter/convert', formData },
          { onError, onSuccess },
        );
        break;
      case 'dict':
        if (!sspDictionary) return;
        setDictionaryName(sspDictionary.label);
        formData.append('iri', sspDictionary.iri);
        convertMutation.mutate(
          { endpoint: '/api/converter/ssp/convert', formData },
          { onError, onSuccess },
        );
        break;
    }
  };

  useEffect(() => {
    return useFormStore.subscribe((state, previous) => {
      const inputChanged =
        state.url !== previous.url ||
        state.files[0] !== previous.files[0] ||
        state.sspDictionary !== previous.sspDictionary;
      if (
        !inputChanged ||
        !(state.url || state.files[0] || state.sspDictionary)
      ) {
        return;
      }
      setConversionError(undefined);
      setOfnFailure(undefined);
      // Warn only while step 3 shows a result that the next conversion would replace.
      const status = state.dictionaryStatus?.status;
      if (status && status !== 'Error') {
        setShowWarningBar(true);
      }
    });
  }, [setShowWarningBar]);

  const hasError = !!conversionError || !!fileError;

  const isDisabled =
    (!formUrl && (!formFile || !!fileError) && !sspDictionary) ||
    convertMutation.isPending;

  return (
    <GovWizardItem
      color={hasError ? 'error' : 'primary'}
      collapsible
      prefix="2"
      headline={<span>{t('Headline')}</span>}
      annotation={<span className="text-left">{t('Annotation')}</span>}
      isExpanded={
        files.length > 0 || (!!formUrl && !urlError) || !!sspDictionary
      }
    >
      <div className="space-y-5">
        <ErrorInfobar
          isHidden={!hasError}
          fileError={fileError}
          conversionError={conversionError}
          ofnFailure={ofnFailure}
        />
        <WarningInfobar isHidden={!showWarningBar} />
        <GovButton
          color="primary"
          size="l"
          type="solid"
          disabled={isDisabled}
          onClick={handleConvert}
          loading={convertMutation.isPending.toString()}
        >
          {t('Button')}
        </GovButton>
      </div>
    </GovWizardItem>
  );
};
