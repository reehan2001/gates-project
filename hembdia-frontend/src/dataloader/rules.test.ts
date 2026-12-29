import { describe, expect, it } from 'vitest';
import { cleanValues, kisumuNow } from './fields';
import { auditScore, dastScore, getReferrals, phqScore } from './crf/survey';
import { checkForm, forms, type FormKey } from './forms';
import { checkLabFile, LAB_COLUMNS, labTemplate, parseCsv } from './labFile';
import { createMockRecordService } from './mockRecordService';
import { mockRecords, sampleValues } from './mockRecords';
import { getAlerts, getStatus, getUrgent, getNextStudyId } from './records';

const check = (key: FormKey, changes: Record<string, string> = {}, diary = {}) =>
  checkForm(forms[key], { ...sampleValues[key], ...changes }, diary);

describe('form checks', () => {
  it.each([
    'screening',
    'survey',
    'exam',
    'ultrasound',
    'diary',
    'kisumuLabs',
    'cupVolume',
  ] as const)('accepts the sample %s values without warnings', (key) => {
    expect(check(key, {}, sampleValues.diary)).toEqual({ errors: {}, warnings: [] });
  });

  it.each([
    ['kisumuLabs', 'haemoglobin', '132', 'Must be between 2 and 25 g/dL.'],
    ['kisumuLabs', 'haemoglobin', '11,2', 'Enter a number, such as 12.5.'],
    ['kisumuLabs', 'haemoglobin', '-5', 'Enter a number, such as 12.5.'],
    ['kisumuLabs', 'haemoglobin', '', 'Enter a value.'],
    ['kisumuLabs', 'vwfDone', '', 'Choose an option.'],
    ['kisumuLabs', 'collectedOn', '2026-02-30', 'Enter a real date.'],
    ['kisumuLabs', 'collectedOn', '2999-01-01', 'This is in the future.'],
    ['diary', 'periodDay', '2.5', 'Enter a whole number, such as 3.'],
    ['diary', 'cupOut', '2026-12-10T06:30', 'Must be after the cup was put in.'],
    ['ultrasound', 'fibroids', 'maybe', 'Choose one of the options.'],
  ] as const)('%s: %s "%s" gives "%s"', (key, name, value, message) => {
    expect(check(key, { [name]: value }).errors).toEqual({ [name]: message });
  });

  it('accepts the current time in Kisumu', () => {
    expect(check('cupVolume', { receivedAt: kisumuNow() }).errors).toEqual({});
  });

  it('does not ask for results of a test that was not done', () => {
    expect(check('kisumuLabs', { thyroidDone: 'no', tsh: '' }).errors).toEqual({});
  });

  it('checks that white cell percentages total about 100', () => {
    expect(check('kisumuLabs', { neutrophils: '75' }).errors.neutrophils).toContain('total 120');
  });

  it('warns about unusual cup timing and measurements without blocking', () => {
    expect(check('diary', { cupOut: '2026-12-10T17:00' }).warnings[0]).toContain('10 hours');
    const cup = check(
      'cupVolume',
      { receivedAt: '2026-12-10T18:30', mass: '40' },
      sampleValues.diary,
    );
    expect(cup.errors).toEqual({});
    expect(cup.warnings).toHaveLength(2);
  });

  it('drops values of hidden fields', () => {
    expect(
      cleanValues(forms.ultrasound.groups, { fibroids: 'no', fibroidCount: '3', scanDate: ' ' }),
    ).toEqual({ fibroids: 'no' });
  });
});

describe('screening form', () => {
  it.each([
    [{ birthYear: '2013' }, 'ages 15 to 45'],
    [{ birthYear: '1975' }, 'ages 15 to 45'],
    [{ lastPeriod: '2026-08-05' }, 'last period was 2 or more months ago'],
    [{ everPregnant: 'yes', everDelivered: 'yes', lastDelivery: '2026-05-01' }, 'less than 6'],
    [{ contraception: 'injection,iud', contraceptionReasons: 'prevent-pregnancy' }, 'IUD'],
    [{ contraception: 'injection', contraceptionReasons: 'suppress-period' }, 'suppress'],
    [{ hcg: 'positive' }, 'pregnancy test'],
    [{ agreesCup: 'no' }, 'menstrual cups'],
  ])('%j is not eligible', (changes, reason) => {
    const { errors, warnings } = check('screening', changes);
    expect(errors).toEqual({});
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain(reason);
  });

  it.each<Record<string, string>>([
    { birthYear: '2011', birthMonth: '10' },
    { birthYear: '1980', birthMonth: '11' },
    { lastPeriod: '2026-08-06' },
    { everPregnant: 'yes', everDelivered: 'yes', lastDelivery: '2026-04-05' },
  ])('%j is still eligible at the limit', (changes) => {
    expect(check('screening', changes).warnings).toEqual([]);
  });
});

describe('survey scores and referrals', () => {
  const all = (prefix: string, count: number, answer: string) =>
    Object.fromEntries(Array.from({ length: count }, (_, i) => [`${prefix}${i + 1}`, answer]));

  it('scores PHQ-9 from 0 to 27, not from the numbers printed on the form', () => {
    expect(phqScore(all('phq', 9, 'not-at-all'))).toBe(0);
    expect(phqScore(all('phq', 9, 'nearly-every-day'))).toBe(27);
    expect(phqScore(all('phq', 9, 'declined'))).toBe(0);
  });

  it('scores AUDIT from 0 to 40', () => {
    const most = {
      ...all('audit', 8, 'every-day'),
      audit1: 'four-or-more-times-per-week',
      audit2: '10-or-more',
      audit3: 'daily-or-almost-daily',
      audit9: 'yes-during-the-last-year',
      audit10: 'yes-during-the-last-year',
    };
    expect(auditScore(most)).toBe(40);
    expect(auditScore({ ...most, audit1: 'never' })).toBe(0);
  });

  it('scores DAST-10 with the reversed question', () => {
    expect(dastScore(all('dast', 10, 'yes'))).toBe(9);
    expect(dastScore({ ...all('dast', 10, 'yes'), dast3: 'no' })).toBe(10);
    expect(dastScore({ dast1: 'no', dast2: 'yes' })).toBe(0);
  });

  it.each([
    [{ phq9: 'several-days' }, ['study nurse now']],
    [{ ...all('phq', 3, 'nearly-every-day') }, []],
    [{ ...all('phq', 3, 'nearly-every-day'), phq4: 'several-days' }, ['mental health']],
    [{ raped: 'yes' }, ['gender-based violence']],
    [{ phq9: 'declined', raped: 'declined' }, []],
  ])('%j refers to %j', (values, expected) => {
    const referrals = getReferrals(values);
    expect(referrals).toHaveLength(expected.length);
    expected.forEach((text, index) => expect(referrals[index]).toContain(text));
  });

  it('lets any survey question be left blank', () => {
    expect(checkForm(forms.survey, {}).errors).toEqual({});
  });
});

describe('every form', () => {
  it.each(Object.entries(forms))('%s has unique names and answers', (_, { groups }) => {
    const fields = groups.flatMap((group) => group.fields);
    expect(new Set(fields.map(({ name }) => name)).size).toBe(fields.length);
    for (const field of fields) {
      if (field.kind !== 'choice' && field.kind !== 'multi') continue;
      const values = field.options.map(({ value }) => value);
      expect(new Set(values).size).toBe(values.length);
      expect(values.join('')).not.toMatch(/,/);
    }
  });
});

describe('record status', () => {
  it('works out each made-up record', () => {
    expect(mockRecords.map(getStatus)).toEqual([
      'submitted',
      'submitted',
      'returned',
      'hasErrors',
      'ready',
      'incomplete',
      'ready',
      'hasErrors',
      'hasErrors',
      'submitted',
      'incomplete',
      'incomplete',
    ]);
  });

  it('lists returned records first, then errors, then missing data', () => {
    expect(getUrgent(mockRecords).map(({ studyId }) => studyId)).toEqual(
      ['003', '004', '008', '009', '006', '011', '012'].map((number) => `KEN-${number}`),
    );
  });

  it('shows referrals on the record', () => {
    expect(getAlerts(mockRecords[5]!)).toEqual([
      'Referral needed: counselling or mental health support.',
    ]);
    expect(getAlerts(mockRecords[0]!)).toEqual([]);
  });

  it.each([
    [[], 'KEN-001'],
    [['KEN-001', 'KEN-002', 'KEN-003', 'KEN-004', 'KEN-005'], 'KEN-006'],
    [['KEN-001', 'KEN-005'], 'KEN-006'],
    [['KEN-009', 'KEN-010'], 'KEN-011'],
    [['KEN-999'], 'KEN-1000'],
  ])('after %j the next study ID is %s', (used, next) => {
    expect(getNextStudyId(used.map((studyId) => ({ studyId })))).toBe(next);
  });
});

describe('mock service', () => {
  it('refuses to change or resubmit a submitted record', async () => {
    const service = createMockRecordService();
    await expect(service.markUnavailable('KEN-001', 'diary', 'x')).rejects.toThrow();
    await expect(service.submit('KEN-001')).rejects.toThrow();
  });

  it('moves a record to the recycle bin and back, and locks it in between', async () => {
    const service = createMockRecordService();
    const find = (records: typeof mockRecords) =>
      records.find(({ studyId }) => studyId === 'KEN-012')!;

    const binned = find(await service.deleteRecord('KEN-012', 'Duplicate record'));
    expect(binned.deleted?.reason).toBe('Duplicate record');
    await expect(service.markUnavailable('KEN-012', 'diary', 'x')).rejects.toThrow('recycle bin');
    // The number stays taken while the record is in the bin.
    expect((await service.addParticipant()).at(-1)?.studyId).toBe('KEN-013');

    const restored = find(await service.restoreRecord('KEN-012'));
    expect(restored.deleted).toBeUndefined();
    expect(restored.sections).toEqual(binned.sections);
    expect(restored.history.slice(0, 2).map(({ action }) => action)).toEqual([
      'Restored from the recycle bin',
      'Moved to the recycle bin',
    ]);
  });

  it('refuses to delete a submitted record', async () => {
    await expect(createMockRecordService().deleteRecord('KEN-001', 'x')).rejects.toThrow('locked');
  });

  it('refuses to submit a record that is not ready', async () => {
    await expect(createMockRecordService().submit('KEN-006')).rejects.toThrow('not ready');
  });

  it('marks only the chosen notifications as read', async () => {
    const result = await createMockRecordService().markNotificationsRead(['n1']);
    expect(result.map(({ read }) => read)).toEqual([true, false, true]);
  });
});

describe('lab file', () => {
  const line = (studyId: string, changes: Record<string, string> = {}) =>
    LAB_COLUMNS.map(
      (column) => ({ ...sampleValues.kisumuLabs, studyId, ...changes })[column] ?? '',
    ).join(',');
  const file = (...lines: string[]) => checkLabFile(labTemplate + lines.join('\r\n'), mockRecords);

  it('reads quotes, line breaks inside quotes, semicolons and a byte order mark', () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, ""y""","1\n2"\n\n')).toEqual([
      ['a', 'b'],
      ['x, "y"', '1\n2'],
    ]);
    expect(parseCsv('a;b\n1;2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('accepts a good row and explains each bad one', () => {
    const result = file(
      line('ken-009', { cbcDone: 'YES' }),
      line('KEN-012', { haemoglobin: '132' }),
      line('KEN-999'),
      line('KEN-001'),
      line('KEN-006'),
      line(''),
    );
    if (!('rows' in result)) throw new Error('Expected rows');
    expect(result.rows.map(({ studyId, problems }) => [studyId, problems.join(' ')])).toEqual([
      ['KEN-009', ''],
      ['KEN-012', 'Haemoglobin: Must be between 2 and 25 g/dL.'],
      ['KEN-999', 'No participant has this study ID.'],
      ['KEN-001', 'This record is in the database and is locked.'],
      ['KEN-006', 'Already has lab results. Change them on the participant page.'],
      ['', 'The study ID is missing.'],
    ]);
    expect(result.rows[0]?.values).toEqual(sampleValues.kisumuLabs);
  });

  it('rejects repeated study IDs, and results for tests marked as not done', () => {
    const repeated = file(line('KEN-009'), line('KEN-009'));
    expect('rows' in repeated && repeated.rows.every(({ problems }) => problems.length)).toBe(true);
    const unexpected = file(line('KEN-009', { thyroidDone: 'no' }));
    expect('rows' in unexpected && unexpected.rows[0]?.problems[0]).toContain('Has a result');
  });

  it.each([
    ['', 'no results'],
    [labTemplate, 'no results'],
    ['studyId\nKEN-009', 'columns are missing'],
    [`name,${labTemplate}Jane,${line('KEN-009')}`, 'not in the template'],
  ])('rejects a file with the wrong shape', (text, message) => {
    const result = checkLabFile(text, mockRecords);
    expect('problem' in result && result.problem).toContain(message);
  });
});
