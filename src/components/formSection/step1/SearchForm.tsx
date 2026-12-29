import { GovFormControl, GovFormGroup } from '@gov-design-system-ce/react';
import { useTranslations } from 'next-intl';
import Select from 'react-select';

import { useFormStore } from '@/store/formStore';
import { useSSPDictionariesStore } from '@/store/sspDictionariesStore';

export const SearchForm = () => {
  const t = useTranslations('Home.FormSection.Step1');

  const sspDictionaries = useSSPDictionariesStore(
    (state) => state.dictionaries,
  );

  const setSspDictionary = useFormStore((state) => state.setSspDictionary);

  const dictionariesMapped = sspDictionaries.map((dictionary) => ({
    value: dictionary.slovnik.value,
    label: dictionary.nazev_slovniku.value,
  }));

  const handleSelectChange = (
    option: { value: string; label: string } | null,
  ) => {
    setSspDictionary({
      label: option?.label ?? '',
      iri: option?.value ?? '',
    });
  };

  return (
    <GovFormControl className="w-full">
      <GovFormGroup>
        <Select
          className="h-10 w-full rounded-lg"
          options={dictionariesMapped}
          placeholder={t('DictForm.SelectDictPlaceholder')}
          noOptionsMessage={() => t('DictForm.SelectDictNoOptions')}
          onChange={handleSelectChange}
          styles={{
            control: (provided) => ({
              ...provided,
              borderRadius: '8px',
              paddingRight: '10px',
              height: '40px',
              border: '1px solid #b0b0b0',
              cursor: 'text',
            }),
            indicatorSeparator: () => ({
              display: 'none',
            }),
            option: (provided, state) => ({
              ...provided,
              backgroundColor:
                state.isSelected || state.isFocused ? '#e2e2e2' : 'white',
              color: 'black',
              cursor: 'pointer',
            }),
          }}
        />
      </GovFormGroup>
    </GovFormControl>
  );
};
