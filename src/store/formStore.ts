/* eslint-disable no-unused-vars */
import { create } from 'zustand';

import { ConversionType, SSPDictionaryType, StatusType } from '@/lib/appTypes';
import type { ConversionResponseWithConformanceIssues } from '@/lib/ofnConformance';

type FormStoreType = {
  files: File[];
  url?: string;
  urlError?: string;
  fileError?: string;
  dictionaryStatus: StatusType | null;
  conversionResponse: ConversionResponseWithConformanceIssues | null;
  sspDictionary: SSPDictionaryType | null;
  typeOfConversion: ConversionType;
  dictionaryName: string | null;
  showWarningBar?: boolean;
};

type FormStoreActions = {
  addFile: (file: File) => void;
  removeFile: (file: File) => void;
  setUrl: (url?: string) => void;
  setUrlError: (error?: string) => void;
  setConversionResponse: (response: ConversionResponseWithConformanceIssues) => void;
  setDictionaryStatus: (status: StatusType | null) => void;
  setSspDictionary: (sspDictionary: SSPDictionaryType | null) => void;
  setTypeOfConversion: (type: ConversionType) => void;
  setDictionaryName: (name: string | null) => void;
  setShowWarningBar: (show: boolean) => void;
  resetForms: () => void;
};

const initialState: FormStoreType = {
  files: [],
  url: undefined,
  dictionaryStatus: null,
  conversionResponse: null,
  sspDictionary: null,
  typeOfConversion: 'file',
  dictionaryName: null,
  urlError: undefined,
  showWarningBar: false,
};

export const useFormStore = create<FormStoreType & FormStoreActions>((set) => ({
  ...initialState,
  addFile: (file) => set((state) => ({ files: [...state.files, file] })),
  removeFile: (file) =>
    set((state) => ({ files: state.files.filter((f) => f !== file) })),
  setUrl: (url) => set({ url }),
  setUrlError: (urlError) => set({ urlError }),
  setConversionResponse: (data) => set({ conversionResponse: data }),
  setDictionaryStatus: (dictionaryStatus) => set({ dictionaryStatus }),
  setSspDictionary: (dictionary) => set({ sspDictionary: dictionary }),
  setTypeOfConversion: (type) => set({ typeOfConversion: type }),
  setDictionaryName: (name) => set({ dictionaryName: name }),
  setShowWarningBar: (show) => set({ showWarningBar: show }),
  resetForms: () =>
    set({
      files: [],
      url: undefined,
      sspDictionary: null,
      urlError: undefined,
      fileError: undefined,
    }),
}));
