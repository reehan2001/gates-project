import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { visibleFields, type FieldGroup, type Values } from '../dataloader/fields';
import { forms } from '../dataloader/forms';
import { isFormKey, SECTIONS, type ParticipantRecord } from '../dataloader/records';
import { FactList } from './KeyFacts';
import { answerText } from './patients';

/** Every answer in a form, to read only. */
export function Answers({
  groups,
  values,
  blank,
}: {
  groups: readonly FieldGroup[];
  values: Values;
  /** Shown when there is no value. */
  blank?: string;
}) {
  return (
    <Box
      sx={{
        display: 'grid',
        columnGap: 4,
        rowGap: 2,
        alignItems: 'start',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
      }}
    >
      {groups.map((group) => {
        const facts = visibleFields([group], values).map((field) => ({
          label: field.label,
          value: answerText(field, values[field.name]),
        }));
        return (
          <section key={group.title}>
            <Typography variant="h3" sx={{ fontSize: '0.9375rem', fontWeight: 600, mb: 0.5 }}>
              {group.title}
            </Typography>
            <FactList facts={facts} blank={blank} />
          </section>
        );
      })}
    </Box>
  );
}

/** Lets the doctor read any form the Data Loader filled in. */
export function FormAnswers({ record }: { record: ParticipantRecord }) {
  const [form, setForm] = useState<string>('survey');
  if (!isFormKey(form)) return null;
  const { values = {}, unavailableReason } = record.sections[form];

  return (
    <>
      <TextField
        select
        size="small"
        id="form-choice"
        label="Form"
        value={form}
        onChange={(event) => setForm(event.target.value)}
        slotProps={{ select: { native: true } }}
        sx={{ mb: 2, width: { xs: '100%', sm: 280 } }}
      >
        {SECTIONS.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </TextField>
      {unavailableReason ? (
        <Typography>Not available: {unavailableReason}.</Typography>
      ) : (
        <Answers groups={forms[form].groups} values={values} />
      )}
    </>
  );
}
