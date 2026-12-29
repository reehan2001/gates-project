import {
  choice,
  count,
  date,
  list,
  multi,
  notes,
  text,
  when,
  yesNo,
} from '../dataloader/crf/build';
import type { Field, FieldGroup, Values } from '../dataloader/fields';

/*
 * Form 05, version 1, September 2026, plus the HMB diagnosis. The paper form has no HMB question,
 * but the protocol compares women with HMB to women without it, and trains the AI model on the
 * doctor's diagnosis.
 */

/** The PALM-COEIN causes of heavy menstrual bleeding, from section 1.1 of the protocol. */
const causes = list(
  'Polyps',
  'Adenomyosis',
  'Fibroids',
  'Malignancy or hyperplasia',
  'Clotting disorder',
  'Ovulatory dysfunction',
  'Endometrial',
  'Iatrogenic',
  'Not otherwise classified',
  'Not known yet',
);

const optional = (field: Field): Field => ({ ...field, optional: true });

function drug(number: number, shown: (values: Values) => boolean): Field[] {
  return [
    text(`drug${number}Name`, `Drug ${number}: name and strength`, shown),
    optional(text(`drug${number}Code`, `Drug ${number}: drug code`, shown)),
    text(`drug${number}Dose`, `Drug ${number}: dose, route and how often`, shown),
    count(`drug${number}Days`, `Drug ${number}: number of days`, 365, shown, 'days'),
  ];
}

const given = when('drugsGiven');
const second = (values: Values) => given(values) && when('secondDrug')(values);
const third = (values: Values) => second(values) && when('thirdDrug')(values);

export const diagnosisGroups: readonly FieldGroup[] = [
  {
    title: 'HMB diagnosis',
    fields: [
      choice(
        'hmb',
        'Does she have heavy menstrual bleeding?',
        list('HMB', 'Normal bleeding', 'Not sure yet'),
      ),
      choice('confidence', 'How sure are you?', list('Very sure', 'Fairly sure', 'Not very sure')),
      multi('causes', 'Causes of HMB', causes, when('hmb', 'hmb')),
      { ...notes('findings', 'Findings that support this'), optional: false },
    ],
  },
  {
    title: 'Visit',
    fields: [
      choice('visit', 'Visit', list('Baseline', '3 months', 'Interim')),
      date('visitDate', 'Visit date'),
      choice('knowsLastPeriod', 'Does she know the date of her last period?'),
      date('lastPeriod', 'Start of last menstrual period', when('knowsLastPeriod')),
      choice(
        'lastPeriodAbout',
        'About when was it?',
        list('Less than 1 month ago', 'Over 1 month ago', 'Over 2 months ago', 'Over 3 months ago'),
        when('knowsLastPeriod', 'no'),
      ),
      choice('suspectsPregnancy', 'Does she think she may be pregnant?'),
    ],
  },
  {
    title: 'Other diagnoses',
    fields: [
      choice('otherDiagnoses', 'Any other new diagnoses?'),
      text('otherDescription', 'Describe each diagnosis', when('otherDiagnoses')),
      optional(
        multi(
          'etiologic',
          'Confirmed infections',
          [
            { value: 'BV', label: 'Bacterial vaginosis (BV)' },
            { value: 'CT', label: 'Chlamydia (CT)' },
            { value: 'NG', label: 'Gonorrhoea (NG)' },
            { value: 'TV', label: 'Trichomoniasis (TV)' },
            { value: 'YT', label: 'Yeast infection (YT)' },
          ],
          when('otherDiagnoses'),
        ),
      ),
      optional(
        multi(
          'syndromic',
          'Syndromes',
          [
            { value: 'VDS', label: 'Vaginal discharge (VDS)' },
            { value: 'CVS', label: 'Cervicitis (CVS)' },
            { value: 'PID', label: 'Pelvic inflammatory disease (PID)' },
            { value: 'GUH', label: 'Herpetic genital ulcer (GUH)' },
            { value: 'GUN', label: 'Non-herpetic genital ulcer (GUN)' },
          ],
          when('otherDiagnoses'),
        ),
      ),
    ],
  },
  {
    title: 'Treatment and referral',
    fields: [
      choice('drugsGiven', 'Were any drugs given at UNIM?'),
      ...drug(1, given),
      choice('secondDrug', 'A second drug?', yesNo, given),
      ...drug(2, second),
      choice('thirdDrug', 'A third drug?', yesNo, second),
      ...drug(3, third),
      choice('referred', 'Referred elsewhere for treatment?'),
      text('referredTo', 'Where was she referred?', when('referred')),
      notes('notes', 'Notes'),
    ],
  },
];
