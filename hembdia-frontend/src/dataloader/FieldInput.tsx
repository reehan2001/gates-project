import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import InputAdornment from '@mui/material/InputAdornment';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import TextField from '@mui/material/TextField';
import { useId } from 'react';
import { splitMulti, type Field } from './fields';

interface FieldInputProps {
  field: Field;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

/** Up to this many short answers are shown as buttons. Longer lists open as a menu. */
const MAX_BUTTONS = 3;

const labelStyle = {
  color: 'text.primary',
  fontSize: '0.875rem',
  fontWeight: 500,
  lineHeight: 1.35,
  mb: 0.5,
};
const optionStyle = { '& .MuiFormControlLabel-label': { fontSize: '0.875rem' }, mr: 2 };

/** "None", "Declined" and "Not known yet" cannot be combined with other answers. */
const ALONE = ['none', 'declined', 'not-known-yet'];

function toggle(chosen: string[], item: string): string {
  if (chosen.includes(item)) return chosen.filter((other) => other !== item).join(',');
  if (ALONE.includes(item)) return item;
  return [...chosen.filter((other) => !ALONE.includes(other)), item].join(',');
}

export function FieldInput({ field, value, error, disabled, onChange }: FieldInputProps) {
  const id = useId();
  const label = field.optional ? `${field.label} (optional)` : field.label;
  const helper = error ?? field.help;
  const describedBy = helper ? `${id}-help` : undefined;

  const asButtons =
    field.kind === 'multi' ||
    (field.kind === 'choice' &&
      field.options.length <= MAX_BUTTONS &&
      field.options.every((option) => option.label.length <= 16));

  if (asButtons) {
    const chosen = splitMulti(value);
    return (
      <FormControl error={Boolean(error)} disabled={disabled} fullWidth>
        <FormLabel id={id} sx={labelStyle}>
          {label}
        </FormLabel>
        {field.kind === 'multi' ? (
          <FormGroup row role="group" aria-labelledby={id} aria-describedby={describedBy}>
            {field.options.map((option) => (
              <FormControlLabel
                key={option.value}
                label={option.label}
                sx={optionStyle}
                control={
                  <Checkbox
                    size="small"
                    name={field.name}
                    checked={chosen.includes(option.value)}
                    onChange={() => onChange(toggle(chosen, option.value))}
                    sx={{ p: 0.75 }}
                  />
                }
              />
            ))}
          </FormGroup>
        ) : (
          <RadioGroup
            row
            name={field.name}
            aria-labelledby={id}
            aria-describedby={describedBy}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          >
            {field.options.map((option) => (
              <FormControlLabel
                key={option.value}
                value={option.value}
                label={option.label}
                sx={optionStyle}
                control={<Radio size="small" sx={{ p: 0.75 }} />}
              />
            ))}
          </RadioGroup>
        )}
        {helper && (
          <FormHelperText id={describedBy} sx={{ mx: 0 }}>
            {helper}
          </FormHelperText>
        )}
      </FormControl>
    );
  }

  const unit = field.kind === 'number' ? field.unit : undefined;
  const multiline = field.kind === 'text' && field.multiline;
  const isSelect = field.kind === 'choice';
  const types = { date: 'date', datetime: 'datetime-local' } as const;

  return (
    <Box>
      <FormLabel htmlFor={id} sx={{ ...labelStyle, display: 'block' }} error={Boolean(error)}>
        {label}
      </FormLabel>
      <TextField
        id={id}
        name={field.name}
        size="small"
        hiddenLabel
        select={isSelect}
        type={field.kind === 'date' || field.kind === 'datetime' ? types[field.kind] : 'text'}
        multiline={multiline}
        minRows={multiline ? 2 : undefined}
        value={value}
        disabled={disabled}
        error={Boolean(error)}
        helperText={helper}
        onChange={(event) => onChange(event.target.value)}
        fullWidth
        slotProps={{
          formHelperText: { sx: { mx: 0 } },
          ...(isSelect && { select: { native: true } }),
          ...(unit && {
            input: { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> },
          }),
          htmlInput: {
            autoComplete: 'off',
            ...(field.kind === 'text' && { maxLength: 1000 }),
            ...(field.kind === 'number' && { inputMode: field.whole ? 'numeric' : 'decimal' }),
            ...(unit && { 'aria-label': `${label}, ${unit}` }),
          },
        }}
      >
        {field.kind === 'choice' && [
          <option key="" value="">
            Select
          </option>,
          ...field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          )),
        ]}
      </TextField>
    </Box>
  );
}
