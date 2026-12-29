import type { FieldGroup, Values } from '../fields';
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
 */

const often = list('Never', 'Sometimes', 'Often', 'Always');
const oftenDeclined = list('Never', 'Sometimes', 'Often', 'Always', 'Declined');
const difficulty = list('Not difficult at all', 'Somewhat difficult', 'Very difficult');
const used = list('Entire period', 'Part of period', 'Did not use', 'Declined');
const stopped = list('For all of it', 'For part of it', 'No');
const stoppedOrNa = [...stopped, ...list('Not applicable')];
const agreement = list('Strongly disagree', 'Disagree', 'Agree', 'Strongly agree');
const agreementOrNa = [...agreement, ...list('Not applicable')];
const phqAnswers = list(
  'Not at all',
  'Several days',
  'More than half the days',
  'Nearly every day',
  'Declined',
);
const drinkingAnswers = list(
  'Never',
  'A few days a year',
  'Every month',
  'Every week',
  'Every day',
  'Declined',
);
const harmAnswers = list(
  'No',
  'Yes, but not in the last year',
  'Yes, during the last year',
  'Declined',
);

const pregnant = when('surveyEverPregnant');
const partner = when('hasPartner');
const hadPeriod = when('recentPeriod');
const cleansAfterSex = when('cleansAfterSex');
const drinks = (values: Values) =>
  Boolean(values.audit1) && !['never', 'declined'].includes(values.audit1 ?? '');
const usesDrugs = when('dast1');

const phqQuestions = [
  'Little interest or pleasure in doing things',
  'Felt down, depressed, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Felt tired or had little energy',
  'Poor appetite or overeating',
  'Felt bad about yourself, or that you are a failure or have let yourself or your family down',
  'Trouble concentrating on things, such as reading the newspaper or watching television',
  'Moved or spoke so slowly that others noticed, or been so restless that you moved around a lot more than usual',
  'Thought that you would be better off dead or of hurting yourself in some way',
];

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
      choice(
        'placesStayed',
        'Places stayed for more than 2 weeks, past 6 months',
        list('One', 'Two', 'Three', 'Four or more', "Don't know"),
      ),
    ],
  },
  {
    title: 'Home and water',
    fields: [
      multi(
        'rent',
        'Who paid the rent in the past month?',
        list(
          'Own the place',
          'Paid rent with money',
          'Paid rent with goods or services',
          'Stayed without paying',
          'Someone else paid',
          'Declined',
        ),
      ),
      choice(
        'waterSource',
        'Main source of drinking water',
        list(
          'Piped inside home',
          'Piped to yard or plot',
          'Communal tap or standpipe',
          'Purchased in jerry can',
          'Well water',
          'Bore hole',
          'Rainwater',
          'River, lake or stream',
          'Other',
        ),
      ),
      choice(
        'treatsWater',
        'How often is drinking water filtered, boiled or treated?',
        list(
          'Never',
          'Less than half the time',
          'About half the time',
          'More than half the time',
          'Always',
          "Don't know",
        ),
      ),
      choice('waterDifficulty', 'How difficult is it to get water?', difficulty),
      choice(
        'latrine',
        'Type of latrine at home',
        list(
          'Own flush toilet',
          'Shared flush toilet',
          'Bush or field',
          'Own pit latrine',
          'Shared pit latrine',
          'Own ventilated pit latrine',
          'Shared ventilated pit latrine',
          'Bucket toilet',
          'Other',
        ),
      ),
      choice(
        'privacyDifficulty',
        'How difficult is it to have privacy for cleaning and menstrual hygiene?',
        difficulty,
      ),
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
      choice('gaveSupport', 'Gave financial support to anyone?', yesNoDeclined),
      choice(
        'dependants',
        'People who rely on her for money',
        list('None', 'One', 'Two', 'Three', 'Four', 'Five or more', 'Declined'),
      ),
      choice('borrowedMoney', 'Had to borrow money to survive?', yesNoDeclined),
      choice('bankAccount', 'Has a bank account?', yesNoDeclined),
      choice('savedMoney', 'Has saved money for later?', yesNoDeclined),
      multi(
        'savesWhere',
        'How does she save?',
        list('Bank account', 'Mpesa', 'In the house', 'Another way'),
        when('savedMoney'),
      ),
      multi(
        'givenMoneyBy',
        'Who gave her money in the past 6 months?',
        list('Parents or family', 'Boyfriend or husband', 'Friends', 'Employment', 'Other'),
      ),
      choice('missedMeal', 'Missed a meal in the past 7 days for lack of money?'),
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
    title: 'Contraception and partner',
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
      choice(
        'pregnancyProblem',
        'How much of a problem would pregnancy be now?',
        list('No problem at all', 'A small problem', 'A big problem', "Don't know", 'Declined'),
      ),
      choice('hasPartner', 'Has a boyfriend or husband?', yesNoDeclined),
      count('partnerYears', 'Years together with main partner', 60, partner, 'years'),
      choice('partnerSameHome', 'Does he stay in the same household?', yesNoDeclined, partner),
      choice(
        'partnerCircumcised',
        'Is he circumcised?',
        list('Circumcised', 'Uncircumcised', 'Not sure'),
        partner,
      ),
      choice('partnerChildren', 'Do they have children together?', yesNoDeclined, partner),
      choice(
        'partnerSupport',
        'Did he give financial support in the past month?',
        yesNoDeclined,
        partner,
      ),
    ],
  },
  {
    title: 'Sexual health',
    fields: [
      count('firstSexAge', 'Age at first vaginal sex', 45, undefined, 'years'),
      choice('firstSexForced', 'Tricked, threatened or forced the first time?', yesNoDeclined),
      choice(
        'lastSex',
        'When was the last vaginal sex?',
        list(
          'Today',
          'Yesterday',
          'Two days ago',
          'Three days ago',
          'Four days ago',
          'Five days ago',
          'Six days ago',
          'More than one week ago',
          'More than two weeks ago',
          'Declined',
        ),
      ),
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
      count(
        'hivFirstPositiveAge',
        'Age at first positive test',
        45,
        both(when('hivTested'), when('hivShares'), when('hivResult', 'positive')),
        'years',
      ),
      choice(
        'takesArvs',
        'Taking ARVs?',
        yesNoDeclined,
        both(when('hivTested'), when('hivShares'), when('hivResult', 'positive')),
      ),
      choice('heardOfPrep', 'Heard of PrEP?', yesNoUnknown),
      choice('takesPrep', 'Taking PrEP?', yesNoUnknown, when('heardOfPrep')),
    ],
  },
  {
    title: 'Genital hygiene',
    fields: [
      choice('cleansAfterSex', 'Ever cleans inside the vagina after sex?', yesNoDeclined),
      count(
        'cleansAfterMinutes',
        'Last time, how long after sex?',
        1440,
        cleansAfterSex,
        'minutes',
      ),
      multi(
        'cleansWith',
        'What did she use?',
        list(
          'Dry cloth',
          'Dry tissue',
          'Cloth or tissue with water',
          'Cloth or tissue with soap and water',
          'Wet wipe',
          'Commercial product',
          'Other',
          'Declined',
        ),
        cleansAfterSex,
      ),
      multi(
        'cleansWhy',
        'Why does she clean?',
        list(
          'Avoid getting pregnant',
          'Avoid HIV or STIs',
          'Remove menstrual blood',
          'Keep vagina dry',
          'Keep vagina clean',
          'Other',
          'Declined',
        ),
        cleansAfterSex,
      ),
      choice('dryBeforeSex', 'Puts something inside for a dry or tight feeling?', oftenDeclined),
      choice('dryDuringMenses', 'Puts something inside to stay dry during menses?', oftenDeclined),
      multi(
        'dryWith',
        'What does she use to stay dry?',
        list('Kusunda', 'Cotton wool', 'Tissue', 'Sponge', 'Other'),
        ({ dryDuringMenses = '' }) => ['sometimes', 'often', 'always'].includes(dryDuringMenses),
      ),
      count('wipesDuringMenses', 'Wipes inside per day, during menses', 100, undefined, 'times'),
      count('wipesOther', 'Wipes inside per day, other days', 100, undefined, 'times'),
      choice(
        'douche',
        'Uses a commercial douche, past 6 months',
        list(
          'Never',
          'Once a month or less',
          'Few times a month',
          'Few times a week',
          'Daily',
          'Declined',
        ),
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
      choice('mhmHands', 'I can wash my hands when I want to', often),
      choice('mhmWash', 'I can wash my vagina when I want to', often),
      choice('mhmSoap', 'I worry that I will not have enough soap and water', often),
      choice('mhmFeelClean', 'I feel clean during my period', often),
      choice('mhmDispose', 'At home, I worry about where to dispose of used materials', often),
      choice('mhmChange', 'At home, I can change my materials when I want to', often),
      choice('mhmPlace', 'At home, I am satisfied with the place I use to change', often),
      choice('mhmChangeWorry', 'At home, I worry that I cannot change when I need to', often),
      choice('confidentHome', 'I feel confident managing my period at home', agreement),
      choice('confidentWork', 'I feel confident managing my period at work', agreementOrNa),
      choice('confidentSchool', 'I feel confident managing my period at school', agreementOrNa),
    ],
  },
  {
    title: 'Safety',
    fields: [
      choice(
        'partnerThreatens',
        'Past 3 months: a partner threatened, frightened or insulted her?',
        yesNoDeclined,
      ),
      choice('partnerHurt', 'Past 3 months: a partner physically hurt her?', yesNoDeclined),
      choice(
        'partnerForced',
        'Past 3 months: a partner forced her into sexual activities?',
        yesNoDeclined,
      ),
      choice('assaulted', 'Past 3 months: physically assaulted?', yesNoDeclined),
      choice('raped', 'Past 3 months: raped or forced to have sex?', yesNoDeclined),
    ],
  },
  {
    title: 'Mood, last 2 weeks',
    fields: phqQuestions.map((question, index) => choice(`phq${index + 1}`, question, phqAnswers)),
  },
  {
    title: 'Childhood',
    fields: [
      choice('childHomeless', 'Ever homeless or living on the street as a child?', yesNoDeclined),
      choice(
        'childHit',
        'Hit repeatedly, punched, kicked or burnt by someone in the household?',
        yesNoDeclined,
      ),
      choice('childUnwanted', 'Any unwanted sexual experiences?', yesNoDeclined),
      choice('childForced', 'Forced to have sex before the age of 17?', yesNoDeclined),
      choice(
        'childAuthority',
        'Upsetting sexual experiences before 17 with a related adult or someone in authority?',
        yesNoDeclined,
      ),
    ],
  },
  {
    title: 'Alcohol',
    fields: [
      choice(
        'audit1',
        'How often do you have a drink containing alcohol?',
        list(
          'Never',
          'Monthly or less',
          'Two to four times a month',
          'Two to three times per week',
          'Four or more times per week',
          'Declined',
        ),
      ),
      choice(
        'audit2',
        'How many drinks on a typical day when drinking?',
        list('1 to 2', '3 to 4', '5 to 6', '7 to 9', '10 or more', 'Declined'),
        drinks,
      ),
      choice(
        'audit3',
        'How often do you have six or more drinks on one occasion?',
        list(
          'Never',
          'Less than monthly',
          'Monthly',
          'Weekly',
          'Daily or almost daily',
          'Declined',
        ),
        drinks,
      ),
      choice('audit4', 'Not able to stop drinking once started?', drinkingAnswers, drinks),
      choice(
        'audit5',
        'Failed to do what was expected because of drinking?',
        drinkingAnswers,
        drinks,
      ),
      choice('audit6', 'Needed a first drink in the morning?', drinkingAnswers, drinks),
      choice('audit7', 'Felt guilt or remorse after drinking?', drinkingAnswers, drinks),
      choice(
        'audit8',
        'Unable to remember the night before because of drinking?',
        drinkingAnswers,
        drinks,
      ),
      choice('audit9', 'Has anyone been injured because of your drinking?', harmAnswers, drinks),
      choice(
        'audit10',
        'Has anyone been concerned about your drinking or suggested you cut down?',
        harmAnswers,
        drinks,
      ),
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
      choice('dast3', 'Always able to stop when you want to?', yesNoDeclined, usesDrugs),
      choice('dast4', 'Had blackouts or flashbacks?', yesNoDeclined, usesDrugs),
      choice('dast5', 'Felt bad or guilty about your drug use?', yesNoDeclined, usesDrugs),
      choice('dast6', 'Has a partner or family member complained?', yesNoDeclined, usesDrugs),
      choice('dast7', 'Neglected your family because of drugs?', yesNoDeclined, usesDrugs),
      choice('dast8', 'Done illegal activities to obtain drugs?', yesNoDeclined, usesDrugs),
      choice('dast9', 'Had withdrawal symptoms when you stopped?', yesNoDeclined, usesDrugs),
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

const fieldsByName = new Map(
  surveyGroups.flatMap(({ fields }) => fields).map((field) => [field.name, field]),
);

/** The position of an answer in its list, or 0 if it is blank or declined. */
function points(values: Values, name: string): number {
  const field = fieldsByName.get(name);
  const answer = values[name];
  if (!answer || answer === 'declined' || field?.kind !== 'choice') return 0;
  return Math.max(
    0,
    field.options.findIndex(({ value }) => value === answer),
  );
}

const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);
const names = (prefix: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => `${prefix}${from + index}`);

/*
 * The paper form numbers its PHQ-9 answers from 1, and its AUDIT answers differently from the
 * published scale. These scores use the published scoring: 0 to 3, and 0 to 4.
 */
export const phqScore = (values: Values) =>
  sum(names('phq', 1, 9).map((name) => points(values, name)));

export const auditScore = (values: Values) =>
  drinks(values)
    ? sum(names('audit', 1, 8).map((name) => points(values, name))) +
      2 * (points(values, 'audit9') + points(values, 'audit10'))
    : 0;

export const dastScore = (values: Values) =>
  usesDrugs(values)
    ? names('dast', 1, 10).filter(
        // Being able to stop is the healthy answer, so it scores the other way round.
        (name) => values[name] === (name === 'dast3' ? 'no' : 'yes'),
      ).length
    : 0;

/** Referrals the protocol asks for (section 10). A nurse or doctor decides what happens. */
export function getReferrals(values: Values): string[] {
  const referrals: string[] = [];
  if (points(values, 'phq9') > 0) {
    referrals.push('Tell the study nurse now: she reported thoughts of death or self-harm.');
  }
  if (phqScore(values) >= 10) {
    referrals.push('Referral needed: counselling or mental health support.');
  }
  if (auditScore(values) >= 8) referrals.push('Referral needed: alcohol counselling.');
  if (dastScore(values) >= 3) referrals.push('Referral needed: drug use support.');
  if (
    ['partnerThreatens', 'partnerHurt', 'partnerForced', 'assaulted', 'raped'].some(
      (name) => values[name] === 'yes',
    )
  ) {
    referrals.push('Referral needed: gender-based violence desk.');
  }
  return referrals;
}
