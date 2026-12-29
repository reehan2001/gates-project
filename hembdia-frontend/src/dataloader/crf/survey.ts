import type { FieldGroup } from '../fields';
import {
  both,
  choice,
  count,
  list,
  multi,
  text,
  when,
  yesNo,
  yesNoDeclined,
  yesNoUnknown,
} from './build';

/*
 * Form 08, version 1, September 2026, English.
 *
 * Left out, for the study team to decide:
 * - Questions about sex work and paying clients, which come from an earlier study. Questions
 *   that only mentioned it in passing are kept without those words.
 * - Section 10 (sexual satisfaction), which looks like a published scale that needs a licence.
 *
 * Removed on 29 December 2026, because the study team marked them as not needed: 80 questions,
 * including PHQ-9, AUDIT, partner violence and most of DAST-10. The referral rules in section 10
 * of the protocol cannot be worked out without them, so the app gives no referral alerts.
 */

const often = list('Never', 'Sometimes', 'Often', 'Always');
const used = list('Entire period', 'Part of period', 'Did not use', 'Declined');
const stopped = list('For all of it', 'For part of it', 'No');
const stoppedOrNa = [...stopped, ...list('Not applicable')];
const agreement = list('Strongly disagree', 'Disagree', 'Agree', 'Strongly agree');
const agreementOrNa = [...agreement, ...list('Not applicable')];

const pregnant = when('surveyEverPregnant');
const hadPeriod = when('recentPeriod');
const usesDrugs = when('dast1');

export const surveyGroups: readonly FieldGroup[] = [
  {
    title: 'Background',
    fields: [
      choice('surveyPlace', 'Location of survey', list('UNIM', 'Other')),
      choice(
        'birthCountry',
        'Country of birth',
        list('Kenya', 'Uganda', 'Tanzania', 'Other', 'Declined'),
      ),
      choice(
        'ethnicGroup',
        'Ethnic group or tribe',
        list('Luo', 'Kikuyu', 'Kisii', 'Kalenjin', 'Luhya', 'Meru', 'Masai', 'Other', 'Declined'),
      ),
      choice(
        'education',
        'Highest level of school',
        list(
          'Never attended school',
          'Some primary',
          'Completed primary',
          'Some secondary',
          'Completed secondary',
          'Some vocational, college or university',
          'Completed vocational, college or university',
          'Other',
          'Declined',
        ),
      ),
      count('surveyKisumuYears', 'Years lived in Kisumu', 60, undefined, 'years'),
    ],
  },
  {
    title: 'Work and money',
    fields: [
      multi(
        'employment',
        'Employment in the past 6 months',
        list(
          'Regularly employed',
          'Casual worker',
          'Self-employed',
          'Looking for work',
          'Student',
          'Housewife',
        ),
      ),
      multi(
        'incomeSources',
        'Ways of earning income, past 6 months',
        list(
          'Street vendor',
          'Selling second hand clothes',
          'Fisherwoman or beach operator',
          'Housekeeper or nanny',
          'Farmer',
          'Shop worker',
          'Office worker',
          'Hairdresser',
          'Waitress or bar worker',
          'Musician, dancer or performer',
          'Other',
        ),
      ),
      choice(
        'monthlyIncome',
        'Income in the past month (KSH)',
        list(
          'None',
          'Less than 2,000',
          '2,000 to 4,999',
          '5,000 to 9,999',
          '10,000 to 25,000',
          'More than 25,000',
          "Don't know",
          'Declined',
        ),
      ),
      choice(
        'dependants',
        'People who rely on her for money',
        list('None', 'One', 'Two', 'Three', 'Four', 'Five or more', 'Declined'),
      ),
    ],
  },
  {
    title: 'Health',
    fields: [
      choice('sawProvider', 'Seen a healthcare provider in the past 6 months?'),
      choice('admitted', 'Stayed overnight in hospital in the past 6 months?'),
      multi(
        'admittedFor',
        'Why was she in hospital?',
        list(
          'Beaten or attacked',
          'Period problem',
          'Fever',
          'Malaria',
          'HIV',
          'Delivery of baby',
          'Pregnancy',
          'Post abortion care',
          'Pneumonia or chest infection',
          'Other',
        ),
        when('admitted'),
      ),
      choice(
        'antibiotics',
        'Antibiotics in the past 30 days, not for malaria?',
        list('Yes', 'No', "Don't know"),
      ),
      multi(
        'antibioticsFor',
        'What were the antibiotics for?',
        list(
          'Diarrhoea',
          'Flu or cold',
          'Urinary tract infection',
          'Fever',
          'Skin infection',
          'Sexually transmitted infection',
          'Other',
        ),
        when('antibiotics'),
      ),
    ],
  },
  {
    title: 'Pregnancy history',
    fields: [
      choice('surveyEverPregnant', 'Ever been pregnant?', yesNoUnknown),
      count('pregnancies', 'Number of pregnancies', 25, pregnant),
      choice('miscarriage', 'Any miscarriage?', yesNoUnknown, pregnant),
      count('miscarriages', 'Number of miscarriages', 25, both(pregnant, when('miscarriage'))),
      count('liveChildren', 'Children born alive', 25, pregnant),
      choice('prenatalCare', 'Prenatal care in most recent pregnancy?', yesNoDeclined, pregnant),
      choice(
        'deliveryPlace',
        'Place of most recent delivery',
        list('Hospital', 'Clinic', 'Home', 'Other', 'Declined', 'Not applicable'),
        pregnant,
      ),
      multi(
        'pregnancyProblems',
        'Problems in any pregnancy',
        list(
          'None',
          'Cesarean delivery',
          'Infection during pregnancy',
          'Infection after pregnancy',
          'Baby had an infection',
          'Baby was premature',
          'Baby was still born',
          'Other',
        ),
        pregnant,
      ),
      choice('termination', 'Ever terminated a pregnancy?', yesNoUnknown, pregnant),
      count('terminations', 'Number of terminations', 25, both(pregnant, when('termination'))),
      choice(
        'recentTermination',
        'Terminated a pregnancy in the past 6 months?',
        yesNoUnknown,
        both(pregnant, when('termination')),
      ),
    ],
  },
  {
    title: 'Contraception',
    fields: [
      multi(
        'surveyContraception',
        'Family planning methods used now',
        list(
          'None',
          'Birth control pills',
          'Condoms',
          'Injection',
          'Implant',
          'Calendar or rhythm method',
          'Other',
          'Declined',
        ),
      ),
      choice('wantsPregnancy', 'Trying to become pregnant?', yesNoUnknown),
    ],
  },
  {
    title: 'Sexual health',
    fields: [
      choice('recentStiMedicine', 'Antibiotics for an STI in the past 6 months?', yesNoUnknown),
      choice('hivTested', 'Ever been tested for HIV?', yesNoUnknown),
      choice(
        'hivTestWhen',
        'When was the last HIV test?',
        list(
          'Less than 3 months ago',
          '3 to 6 months ago',
          '6 to 12 months ago',
          'More than 12 months ago',
          "Don't know",
          'Declined',
        ),
        when('hivTested'),
      ),
      choice('hivShares', 'Willing to share her status?', yesNo, when('hivTested')),
      choice(
        'hivResult',
        'Result of the last HIV test',
        list('Positive', 'Negative', "Don't know", 'Declined'),
        both(when('hivTested'), when('hivShares')),
      ),
      choice(
        'takesArvs',
        'Taking ARVs?',
        yesNoDeclined,
        both(when('hivTested'), when('hivShares'), when('hivResult', 'positive')),
      ),
    ],
  },
  {
    title: 'Last period',
    fields: [
      choice('recentPeriod', 'Had a period in the past 6 weeks?'),
      count('bleedingDays', 'Days of bleeding', 60, hadPeriod, 'days'),
      choice('flow', 'Was it heavy, normal or light?', list('Heavy', 'Normal', 'Light'), hadPeriod),
      choice('periodPain', 'Pain or cramps?', yesNo, hadPeriod),
      choice('stoppedWork', 'Did it stop her working?', stoppedOrNa, hadPeriod),
      choice('stoppedSchool', 'Did it stop her attending school?', stoppedOrNa, hadPeriod),
      choice('stoppedHousework', 'Did it stop her doing work at home?', stopped, hadPeriod),
      choice('stoppedTravel', 'Did it stop her travelling?', stoppedOrNa, hadPeriod),
    ],
  },
  {
    title: 'Period products',
    fields: [
      choice('usedPads', 'Disposable pads', used, hadPeriod),
      choice('usedReusable', 'Reusable pads', used, hadPeriod),
      choice('usedCloth', 'Cloth', used, hadPeriod),
      choice('usedCotton', 'Cotton wool', used, hadPeriod),
      choice('usedTissue', 'Tissues', used, hadPeriod),
      choice('usedTampons', 'Tampons', used, hadPeriod),
      choice('usedCup', 'Menstrual cup', used, hadPeriod),
      choice('usedOther', 'Other, such as sponge or foam', used, hadPeriod),
      multi(
        'productsFrom',
        'Who provides the product she normally uses?',
        list(
          'Myself',
          'Boyfriend or husband',
          'Employer',
          'Family member',
          'KISWA',
          'Other NGO',
          'Someone else',
        ),
      ),
    ],
  },
  {
    title: 'Managing periods',
    fields: [
      choice('mhmComfort', 'My menstrual materials are comfortable', often),
      choice('mhmClean', 'I am satisfied with how clean my materials are', often),
      choice('mhmSupply', 'I can get more of my preferred materials when I need to', often),
      choice('mhmFeelClean', 'I feel clean during my period', often),
      choice('confidentHome', 'I feel confident managing my period at home', agreement),
      choice('confidentWork', 'I feel confident managing my period at work', agreementOrNa),
      choice('confidentSchool', 'I feel confident managing my period at school', agreementOrNa),
    ],
  },
  {
    title: 'Drugs, past year',
    fields: [
      choice('dast1', 'Used drugs other than for medical reasons?', yesNoDeclined),
      multi(
        'drugsTried',
        'Which drugs has she tried?',
        list(
          'Bhang or njaga',
          'Kuber or Ndovu',
          'Miraa',
          'Cocaine',
          'Pain medication',
          'Sleeping medication',
          'Other',
          'Declined',
        ),
        usesDrugs,
      ),
      choice('dast2', 'Taken more than one drug at a time?', yesNoDeclined, usesDrugs),
      choice('dast10', 'Had medical problems because of drug use?', yesNoDeclined, usesDrugs),
    ],
  },
  {
    title: 'Interviewer',
    fields: [
      choice(
        'interviewQuality',
        'Quality of the interview',
        list('Excellent', 'Good', 'Fair', 'Poor'),
      ),
      choice(
        'cooperation',
        'How cooperative was the participant?',
        list(
          'Very cooperative',
          'Somewhat cooperative',
          'Somewhat uncooperative',
          'Very uncooperative',
        ),
      ),
      choice(
        'confidentialityConcern',
        'Concerned about confidentiality?',
        list('Not at all', 'Somewhat', 'A lot'),
      ),
      choice(
        'truthfulness',
        'How truthful did she seem?',
        list(
          'Completely truthful',
          'Somewhat truthful',
          'Somewhat untruthful',
          'Completely untruthful',
          'Difficult to judge',
        ),
      ),
      text('interviewNotes', 'Interviewer notes'),
    ],
  },
];
