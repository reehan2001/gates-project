import type { FieldGroup, Values } from '../fields';
import { choice, count, date, list, multi, text, when, yesNo } from './build';

/*
 * Form 01, version 1, September 2026. Left out: the HIV test and vaginal swab questions, which
 * belong to an earlier study and are not part of the HeMBDia protocol.
 */

const usesContraception = (values: Values) =>
  Boolean(values.contraception) && values.contraception !== 'none';

export const screeningGroups: readonly FieldGroup[] = [
  {
    title: 'Inclusion',
    fields: [
      date('visitDate', 'Visit date'),
      { kind: 'number', name: 'birthMonth', label: 'Month of birth', min: 1, max: 12, whole: true },
      {
        kind: 'number',
        name: 'birthYear',
        label: 'Year of birth',
        min: 1940,
        max: 2026,
        whole: true,
      },
      count('kisumuYears', 'Years lived in the Kisumu area', 60, undefined, 'years'),
      count('kisumuMonths', 'Extra months in the Kisumu area', 11, undefined, 'months'),
      date('lastPeriod', 'Start of last menstrual period'),
      choice('agreesVisits', 'Agrees to 4 study visits over 6 months?'),
      choice('agreesCup', 'Agrees to try menstrual cups?'),
    ],
  },
  {
    title: 'Exclusion',
    fields: [
      choice('everPregnant', 'Ever been pregnant?'),
      choice('everDelivered', 'Ever delivered a baby?', yesNo, when('everPregnant')),
      date('lastDelivery', 'Date of last delivery', when('everDelivered')),
      multi(
        'contraception',
        'Family planning methods used now',
        list('None', 'Birth control pills', 'Injection', 'Implant', 'IUD', 'Other'),
      ),
      text('contraceptionOther', 'Which other method?', when('contraception', 'other')),
      multi(
        'contraceptionReasons',
        'Reasons for using it',
        list(
          'Prevent pregnancy',
          'Regulate period',
          'Suppress period',
          'Treat a medical condition',
        ),
        usesContraception,
      ),
      choice('urineProvided', 'Urine given for a pregnancy test?'),
      text('noUrineReason', 'Why not?', when('urineProvided', 'no')),
      choice('hcg', 'Urine pregnancy test', list('Negative', 'Positive'), when('urineProvided')),
      multi(
        'otherExclusions',
        'Other reasons to exclude',
        list('None', 'Changed her mind', 'Unreliable', 'Other'),
      ),
      text('otherExclusionDetail', 'What is the other reason?', when('otherExclusions', 'other')),
    ],
  },
  {
    title: 'Consent',
    fields: [
      choice('refusedConsent', 'Did she refuse to take part?'),
      multi(
        'refusalReasons',
        'Reasons for refusing',
        list(
          'Does not want to use a menstrual cup',
          'Not interested',
          'Uncertain and wants to think',
          'Other',
        ),
        when('refusedConsent'),
      ),
      text('refusalOther', 'What is the other reason?', when('refusalReasons', 'other')),
    ],
  },
];

/** Whole months between two YYYY-MM-DD dates. */
function monthsBetween(from: string, to: string): number {
  const [fromYear = 0, fromMonth = 0, fromDay = 0] = from.split('-').map(Number);
  const [toYear = 0, toMonth = 0, toDay = 0] = to.split('-').map(Number);
  return (toYear - fromYear) * 12 + toMonth - fromMonth - (toDay < fromDay ? 1 : 0);
}

/** Applies the eligibility rules to the answers given so far. Blank answers are ignored. */
export function getIneligibleReasons(values: Values): string[] {
  const { visitDate, birthMonth, birthYear, lastPeriod, lastDelivery } = values;
  const reasons: string[] = [];
  const add = (applies: boolean, reason: string) => {
    if (applies) reasons.push(`Not eligible: ${reason}.`);
  };

  if (visitDate && birthMonth && birthYear) {
    // Only the month of birth is known, so the first day of that month is used.
    const born = `${birthYear}-${birthMonth.padStart(2, '0')}-01`;
    const years = Math.floor(monthsBetween(born, visitDate) / 12);
    add(years < 15 || years > 45, `she is ${years}, and the study is for ages 15 to 45`);
  }
  if (visitDate && lastPeriod) {
    add(monthsBetween(lastPeriod, visitDate) >= 2, 'her last period was 2 or more months ago');
  }
  if (visitDate && lastDelivery) {
    add(monthsBetween(lastDelivery, visitDate) < 6, 'she delivered less than 6 months ago');
  }
  add(values.agreesVisits === 'no', 'she does not agree to the study visits');
  add(values.agreesCup === 'no', 'she does not agree to try menstrual cups');
  add(when('contraception', 'iud')(values), 'she uses an IUD');
  add(
    when('contraceptionReasons', 'suppress-period')(values),
    'she uses family planning to suppress her period',
  );
  add(values.hcg === 'positive', 'her pregnancy test is positive');
  add(
    Boolean(values.otherExclusions) && values.otherExclusions !== 'none',
    'another reason was recorded',
  );
  add(values.refusedConsent === 'yes', 'she refused to take part');
  return reasons;
}
