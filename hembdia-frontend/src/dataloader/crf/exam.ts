import type { Field, FieldGroup } from '../fields';
import { both, choice, count, date, list, measure, multi, notes, text, when, yesNo } from './build';

/* Form 04, version 1, September 2026. */

const normalAbnormal = list('Normal', 'Abnormal');
const vaginalSite = list('Cervical', 'Vaginal', 'Both');
const externalSites = list('Labia majora', 'Labia minora', 'Introitus', 'Clitoris', 'Urethra');

const capital = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

const lymphNodes = ['cervical', 'axillary', 'inguinal'].flatMap((site): Field[] => [
  choice(`${site}Fluctuant`, `${capital(site)}: fluctuant?`, yesNo, when('lymphSites', site)),
  choice(
    `${site}Pain`,
    `${capital(site)}: pain`,
    list('Painful', 'Painless'),
    when('lymphSites', site),
  ),
  choice(
    `${site}Side`,
    `${capital(site)}: side`,
    list('Unilateral', 'Bilateral'),
    when('lymphSites', site),
  ),
]);

const externalFindings = list(
  'Erythema',
  'Swelling',
  'Excoriation',
  'Erosion',
  'Abrasion',
  'Vesicles',
  'Ulcers',
  'Warts',
  'Abnormal discharge',
  'Other',
);

const speculumFindings = list(
  'Discharge',
  'Erythema',
  'Bleeding or friable',
  'Ulcer',
  'Vesicle',
  'Ecchymosis',
  'Abrasion',
  'Tear or fissure',
  'Other lesion',
);
const counted = ['ulcer', 'vesicle'];
const described = ['ulcer', 'vesicle', 'ecchymosis', 'abrasion', 'tear-or-fissure', 'other-lesion'];

export const examGroups: readonly FieldGroup[] = [
  {
    title: 'Past history',
    fields: [
      date('examDate', 'Visit date'),
      choice('visit', 'Visit', list('Baseline', '3 months', 'Interim')),
      choice('majorIllness', 'Any major illness in her lifetime?'),
      text('majorIllnessDetail', 'Each illness and its year', when('majorIllness')),
      choice('surgery', 'Any surgery in her lifetime?'),
      text('surgeryDetail', 'Each operation and its year', when('surgery')),
      choice('drugAllergy', 'Allergic to any drugs?'),
      text('drugAllergyDetail', 'Which drugs?', when('drugAllergy')),
    ],
  },
  {
    title: 'Current history',
    fields: [
      choice('dailyMedicine', 'Takes any medicine every day?'),
      text('dailyMedicineDetail', 'Which daily medicines?', when('dailyMedicine')),
      choice('recentMedicine', 'Any medicine in the past month?'),
      text('recentMedicineDetail', 'Which recent medicines?', when('recentMedicine')),
      date('examLastPeriod', 'Start of last menstrual period'),
      choice('bleedingBetween', 'Bleeding between periods in the past 3 months?'),
      choice('missedPeriods', 'Missed any periods in the past 3 months?'),
      choice('pregnant', 'Pregnant?', list('Yes', 'No', 'Suspected')),
      multi(
        'symptoms',
        'Symptoms now or in the past 2 weeks',
        list(
          'None',
          'Vaginal discharge',
          'Change in vaginal discharge',
          'Vaginal bleeding, not menses',
          'Pain or burning on urination',
          'Genital itching',
          'Painful genital ulcer',
          'Painless genital ulcer',
          'Genital warts',
          'Other STD',
        ),
      ),
      text('otherStd', 'Which other STD?', when('symptoms', 'other-std')),
    ],
  },
  {
    title: 'Ulcer history',
    fields: [
      choice('everUlcers', 'Ever had genital or rectal ulcers or sores?'),
      choice(
        'ulcersPainful',
        'Were they painful?',
        list('Painful', 'Painless', "Don't remember"),
        when('everUlcers'),
      ),
      choice('ulcersRepeated', 'More than one time?', yesNo, when('everUlcers')),
      choice(
        'ulcersLast',
        'When was the last time?',
        list(
          'Within 1 week',
          'Within 1 month',
          'Within 3 months',
          'Within 6 months',
          'Within 1 year',
          'More than 1 year ago',
        ),
        both(when('everUlcers'), when('ulcersRepeated')),
      ),
      choice(
        'toldHerpes',
        'Ever told she has genital herpes (HSV-2)?',
        list('Yes', 'No', "Don't know"),
        both(when('everUlcers'), when('ulcersRepeated')),
      ),
    ],
  },
  {
    title: 'General exam',
    fields: [
      choice('temperatureSite', 'Temperature taken by', list('Oral', 'Tympanic')),
      measure('bodyTemperature', 'Temperature', '°C', 30, 45),
      measure('weight', 'Weight', 'kg', 20, 250),
      measure('height', 'Height', 'cm', 100, 220),
      choice('oral', 'Mouth and throat', normalAbnormal),
      multi(
        'oralFindings',
        'Mouth and throat findings',
        list(
          'Pharyngitis with exudate',
          'Pharyngitis without exudate',
          'Abnormal dentition',
          'Gingivitis',
          'Ulcers',
          'Other',
        ),
        when('oral', 'abnormal'),
      ),
      text('oralOther', 'Other mouth finding', when('oralFindings', 'other')),
      choice('lymphatics', 'Lymph nodes', normalAbnormal),
      multi(
        'lymphSites',
        'Which lymph nodes?',
        list('Cervical', 'Axillary', 'Inguinal', 'Other'),
        when('lymphatics', 'abnormal'),
      ),
      ...lymphNodes,
      text('lymphOther', 'Other lymph node finding', when('lymphSites', 'other')),
    ],
  },
  {
    title: 'Abdomen and skin',
    fields: [
      choice('abdomen', 'Abdomen', normalAbnormal),
      multi(
        'abdomenFindings',
        'Abdomen findings',
        list(
          'Bowel sounds increased',
          'Bowel sounds decreased',
          'Distension',
          'Percussion tympanic',
          'Percussion dull',
          'Hepatomegaly',
          'Other',
        ),
        when('abdomen', 'abnormal'),
      ),
      count(
        'hepatomegalySize',
        'Size of hepatomegaly',
        40,
        when('abdomenFindings', 'hepatomegaly'),
        'cm',
      ),
      text('abdomenOther', 'Other abdomen finding', when('abdomenFindings', 'other')),
      choice('skin', 'Skin', normalAbnormal),
      multi(
        'skinLocation',
        'Where on the skin?',
        list('Trunk', 'Palms or soles', 'Groin or thigh', 'Other'),
        when('skin', 'abnormal'),
      ),
      multi(
        'skinFindings',
        'Skin findings',
        list(
          'Edema',
          'Erythema',
          'Erosion',
          'Singular',
          'Macular',
          'Hair loss',
          'Pustular',
          'Vesicular',
          'Purulent',
          'Multiple',
          'Papular',
          'Other',
        ),
        when('skin', 'abnormal'),
      ),
      text('skinOther', 'Other skin finding', when('skinFindings', 'other')),
    ],
  },
  {
    title: 'External genital',
    fields: [
      choice('externalDone', 'External inspection done?'),
      text('externalNotDone', 'Why was it not done?', when('externalDone', 'no')),
      multi(
        'externalFindings',
        'Findings',
        [...list('None'), ...externalFindings],
        when('externalDone'),
      ),
      ...externalFindings.map(({ value, label }) =>
        multi(
          `external-${value}`,
          `${label}: where?`,
          externalSites,
          both(when('externalDone'), when('externalFindings', value)),
        ),
      ),
    ],
  },
  {
    title: 'Speculum exam',
    fields: [
      choice('speculumDone', 'Speculum exam done?'),
      text('speculumNotDone', 'Why was it not done?', when('speculumDone', 'no')),
      { ...measure('vaginalPh', 'Vaginal pH', 'pH', 0, 14), showIf: when('speculumDone') },
      choice(
        'whiffTest',
        'Amine (whiff) test',
        list('Positive', 'Negative', 'Not done'),
        when('speculumDone'),
      ),
      multi(
        'speculumFindings',
        'Speculum findings',
        [...list('None'), ...speculumFindings],
        when('speculumDone'),
      ),
      ...speculumFindings.flatMap(({ value, label }): Field[] => {
        const shown = both(when('speculumDone'), when('speculumFindings', value));
        return [
          choice(
            `speculum-${value}-site`,
            `${label}: where?`,
            value === 'discharge' ? list('From os', 'Vaginal', 'Both') : vaginalSite,
            shown,
          ),
          ...(counted.includes(value)
            ? [count(`speculum-${value}-number`, `${label}: how many?`, 99, shown)]
            : []),
          ...(described.includes(value)
            ? [text(`speculum-${value}-detail`, `${label}: describe`, shown)]
            : []),
        ];
      }),
    ],
  },
  {
    title: 'Bimanual and notes',
    fields: [
      choice('bimanualDone', 'Bimanual exam done?'),
      text('bimanualNotDone', 'Why was it not done?', when('bimanualDone', 'no')),
      multi(
        'bimanualFindings',
        'Bimanual findings',
        list('None', 'Cervical tenderness', 'Adnexal tenderness', 'Adnexal mass', 'Other'),
        when('bimanualDone'),
      ),
      choice(
        'adnexalTendernessSide',
        'Adnexal tenderness: side',
        list('Right', 'Left', 'Bilateral'),
        both(when('bimanualDone'), when('bimanualFindings', 'adnexal-tenderness')),
      ),
      choice(
        'adnexalMassSide',
        'Adnexal mass: side',
        list('Right', 'Left', 'Bilateral'),
        both(when('bimanualDone'), when('bimanualFindings', 'adnexal-mass')),
      ),
      text(
        'bimanualOther',
        'Other bimanual finding',
        both(when('bimanualDone'), when('bimanualFindings', 'other')),
      ),
      notes('examNotes', 'Notes'),
    ],
  },
];
