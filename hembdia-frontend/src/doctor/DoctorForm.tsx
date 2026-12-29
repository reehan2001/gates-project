import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useBlocker } from 'react-router';
import { BackLink } from '../components/BackLink';
import { useGoToParent } from '../components/parentHistory';
import { AppDialog } from '../dataloader/AppDialog';
import {
  cleanValues,
  visibleFields,
  type Errors,
  type FieldGroup,
  type Values,
} from '../dataloader/fields';
import { FieldInput } from '../dataloader/FieldInput';
import { Page } from '../dataloader/Page';

import type { DiagnosisInput } from './DoctorService';

const REASON = 'changeReason';

const sameValues = (a: Values, b: Values) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].every((name) => a[name] === b[name]);

interface DoctorFormProps {
  title: string;
  studyId: string;
  groups: readonly FieldGroup[];
  /** Saved answers, if any. */
  saved?: { complete: boolean; values: Values };
  /** Problems that stop it being saved as complete. */
  check: (values: Values) => Errors;
  /** By default, any change to complete answers needs a reason. */
  isReasonNeeded?: (values: Values) => boolean;
  allowDraft?: boolean;
  saveLabel: string;
  /** Shown above the questions. */
  note?: string;
  columns?: number;
  /** Resolves to true when it worked, which goes back to the patient. */
  onSave: (input: DiagnosisInput) => Promise<boolean>;
  /** Shown beside the form. */
  aside: ReactNode;
}

/** A form on one page, with a warning before unsaved answers are lost. */
export function DoctorForm({
  title,
  studyId,
  groups,
  saved: before,
  check,
  isReasonNeeded,
  allowDraft = false,
  saveLabel,
  note,
  columns = 2,
  onSave,
  aside,
}: DoctorFormProps) {
  const goToParent = useGoToParent();
  const patientPath = `/doctor/patients/${studyId}`;

  // Kept from when the form opened, so saving does not change what counts as an edit.
  const [original] = useState(() => ({
    complete: before?.complete ?? false,
    values: cleanValues(groups, before?.values ?? {}),
  }));
  const [values, setValues] = useState<Values>(original.values);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [failedSaves, setFailedSaves] = useState(0);
  const [saving, setSaving] = useState<'draft' | 'complete' | null>(null);
  const summary = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLFormElement>(null);
  const leaving = useRef(false);

  const cleaned = cleanValues(groups, values);
  const changed = !sameValues(cleaned, original.values);
  const needsReason = isReasonNeeded?.(cleaned) ?? (original.complete && changed);
  const visible = visibleFields(groups, values);
  const busy = saving !== null;
  const blocker = useBlocker(() => changed && !leaving.current);

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changed]);

  // Each failed save moves focus to the summary, so nobody misses it.
  useEffect(() => {
    if (failedSaves > 0) summary.current?.focus();
  }, [failedSaves]);

  function clearError(name: string) {
    if (!errors[name]) return;
    setErrors(Object.fromEntries(Object.entries(errors).filter(([key]) => key !== name)));
  }

  async function save(saved: 'draft' | 'complete') {
    const found = saved === 'complete' ? { ...check(cleaned) } : {};
    if (needsReason && !reason.trim()) found[REASON] = 'Say why you are changing it.';
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFailedSaves(failedSaves + 1);
      return;
    }
    if (original.complete && !changed) {
      await goToParent(patientPath);
      return;
    }
    setSaving(saved);
    const ok = await onSave({
      saved,
      values: cleaned,
      ...(needsReason && { reason: reason.trim() }),
    });
    setSaving(null);
    if (ok) {
      leaving.current = true;
      await goToParent(patientPath);
    }
  }

  const errorNames = Object.keys(errors);
  const labelOf = (name: string) =>
    name === REASON
      ? 'Reason for the change'
      : (visible.find((field) => field.name === name)?.label ?? name);

  return (
    <Page
      title={title}
      detail={
        <Typography variant="body2" color="textSecondary">
          {studyId}
        </Typography>
      }
      actions={<BackLink to={patientPath}>Back to {studyId}</BackLink>}
    >
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          flex: { md: '1 1 0' },
          minHeight: 0,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 2.2fr) minmax(0, 1fr)' },
          gridTemplateRows: { md: 'minmax(0, 1fr)' },
        }}
      >
        <Card
          component="form"
          ref={container}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void save('complete');
          }}
          sx={{ boxShadow: 'none', display: 'flex', flexDirection: 'column', minHeight: 0 }}
        >
          <Box sx={{ p: 2, flex: { md: '1 1 0' }, minHeight: 0, overflowY: { md: 'auto' } }}>
            {errorNames.length > 0 && (
              <Alert severity="error" ref={summary} tabIndex={-1} sx={{ mb: 2, py: 0 }}>
                <strong>Fix these before saving:</strong>
                <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                  {errorNames.map((name) => (
                    <li key={name}>
                      <Link
                        component="button"
                        type="button"
                        sx={{ font: 'inherit', textAlign: 'left' }}
                        onClick={() =>
                          container.current?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus()
                        }
                      >
                        {labelOf(name)}: {errors[name]}
                      </Link>
                    </li>
                  ))}
                </Box>
              </Alert>
            )}
            {note && (
              <Typography variant="body2" sx={{ mb: 2 }}>
                {note}
              </Typography>
            )}
            {groups.map(({ title, fields }) => (
              <Box component="section" key={title} sx={{ mb: 3 }}>
                <Typography variant="h2" sx={{ fontSize: '1.0625rem', mb: 1.5 }}>
                  {title}
                </Typography>
                <Box
                  sx={{
                    display: 'grid',
                    columnGap: 3,
                    rowGap: 2,
                    gridTemplateColumns: {
                      xs: 'minmax(0, 1fr)',
                      sm: 'repeat(2, minmax(0, 1fr))',
                      lg: `repeat(${columns}, minmax(0, 1fr))`,
                    },
                  }}
                >
                  {fields
                    .filter((field) => visible.includes(field))
                    .map((field) => {
                      const wide =
                        field.kind === 'multi' ||
                        (field.kind === 'text' && field.multiline === true);
                      return (
                        <Box key={field.name} sx={{ gridColumn: wide ? '1 / -1' : undefined }}>
                          <FieldInput
                            field={field}
                            value={values[field.name] ?? ''}
                            error={errors[field.name]}
                            disabled={busy}
                            onChange={(value) => {
                              setValues({ ...values, [field.name]: value });
                              clearError(field.name);
                            }}
                          />
                        </Box>
                      );
                    })}
                </Box>
              </Box>
            ))}
          </Box>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1,
              px: 2,
              py: 1,
              borderTop: 1,
              borderColor: 'divider',
              flexShrink: 0,
            }}
          >
            {needsReason && (
              <TextField
                name={REASON}
                label="Reason for the change"
                size="small"
                value={reason}
                disabled={busy}
                error={Boolean(errors[REASON])}
                helperText={errors[REASON]}
                onChange={(event) => {
                  setReason(event.target.value);
                  clearError(REASON);
                }}
                slotProps={{ htmlInput: { maxLength: 300 } }}
                sx={{ flexGrow: 1, minWidth: 220, maxWidth: 420 }}
              />
            )}
            <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
              {allowDraft && !original.complete && (
                <Button
                  loading={saving === 'draft'}
                  disabled={busy}
                  onClick={() => void save('draft')}
                >
                  Save draft
                </Button>
              )}
              <Button
                type="submit"
                variant="contained"
                loading={saving === 'complete'}
                disabled={busy}
              >
                {original.complete ? 'Save changes' : saveLabel}
              </Button>
            </Box>
          </Box>
        </Card>
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>{aside}</Box>
      </Box>
      {blocker.state === 'blocked' && (
        <AppDialog
          title="Leave without saving?"
          confirmLabel="Leave"
          cancelLabel="Keep editing"
          onConfirm={() => blocker.proceed()}
          onClose={() => blocker.reset()}
        >
          <Typography>Your changes to this form will be lost.</Typography>
        </AppDialog>
      )}
    </Page>
  );
}
