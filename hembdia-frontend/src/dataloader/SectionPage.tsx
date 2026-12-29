import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useBlocker, useNavigate, useParams } from 'react-router';
import { AppDialog } from './AppDialog';
import { checkFields, cleanValues, visibleFields, type Errors, type Values } from './fields';
import { FieldInput } from './FieldInput';
import { checkForm, fieldLabel, forms } from './forms';
import { ImagePicker } from './ImagePicker';
import { Page } from './Page';
import {
  isFormKey,
  sectionLabel,
  type ParticipantRecord,
  type SectionKey,
  type UltrasoundImage,
} from './records';
import { StepList } from './StepList';
import { useDataLoader } from './useDataLoader';

export function SectionPage() {
  const { studyId, section } = useParams();
  const record = useDataLoader().records.find((item) => item.studyId === studyId);

  if (!record || !isFormKey(section)) {
    return (
      <Page title="Form not found">
        <Link component={RouterLink} to="/dataloader/participants">
          Back to participants
        </Link>
      </Page>
    );
  }
  // The key starts a fresh form if the address changes to another record or part.
  return <SectionEditor key={`${studyId} ${section}`} record={record} formKey={section} />;
}

const extraLabels: Errors = {
  imagesChecked: 'Pictures',
  changeReason: 'Reason for the change',
};
const MAX_LISTED = 5;

const sameValues = (a: Values, b: Values) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].every((name) => a[name] === b[name]);
const idsOf = (images: readonly UltrasoundImage[] = []) => images.map(({ id }) => id).join();

function SectionEditor({ record, formKey }: { record: ParticipantRecord; formKey: SectionKey }) {
  const { run } = useDataLoader();
  const navigate = useNavigate();
  const form = forms[formKey];
  const { studyId } = record;
  const label = sectionLabel(formKey);
  const recordPath = `/dataloader/participants/${studyId}`;
  const locked = record.submission === 'submitted';
  const diaryValues = record.sections.diary.values;

  /** Pictures are one more step after the questions. */
  const steps = [
    ...form.groups,
    ...(form.hasImages ? [{ title: extraLabels.imagesChecked ?? '', fields: [] }] : []),
  ];
  const stepOf = (name: string) =>
    name === 'imagesChecked'
      ? steps.length - 1
      : form.groups.findIndex(({ fields }) => fields.some((field) => field.name === name));

  // Kept from when the form opened, so saving does not change what counts as an edit.
  const [original] = useState(record.sections[formKey]);
  const [values, setValues] = useState<Values>(original.values ?? {});
  const [images, setImages] = useState(original.images ?? []);
  const [confirmed, setConfirmed] = useState(images.length > 0);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Errors>(() =>
    // Completed data can hold problems, such as from an import. Show them straight away.
    original.saved === 'complete' && !locked
      ? checkForm(form, original.values ?? {}, diaryValues).errors
      : {},
  );
  const [current, setCurrent] = useState(() => Math.max(0, stepOf(Object.keys(errors)[0] ?? '')));
  const [failedSaves, setFailedSaves] = useState(0);
  const [focusRequest, setFocusRequest] = useState<{ name: string } | null>(null);
  const [saving, setSaving] = useState<'draft' | 'complete' | null>(null);
  const summary = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLFormElement>(null);
  const leaving = useRef(false);

  const cleaned = cleanValues(form.groups, values);
  const changed =
    !sameValues(cleaned, original.values ?? {}) || idsOf(images) !== idsOf(original.images);
  const wasComplete = original.saved === 'complete';
  const needsReason = wasComplete && changed;
  const { warnings } = checkForm(form, cleaned, diaryValues);
  const visible = visibleFields(form.groups, values);
  const unanswered = visible.filter(({ name }) => !cleaned[name]).length;
  const busy = saving !== null;
  const isLast = current === steps.length - 1;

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

  // Runs after the right step is on screen.
  useEffect(() => {
    if (!focusRequest) return;
    container.current?.querySelector<HTMLElement>(`[name="${focusRequest.name}"]`)?.focus();
  }, [focusRequest]);

  function goTo(index: number) {
    setCurrent(index);
    body.current?.scrollTo?.({ top: 0 });
    // Moves keyboard and screen reader users to the new step's heading.
    requestAnimationFrame(() => body.current?.querySelector<HTMLElement>('h2')?.focus());
  }

  function showProblem(name: string) {
    const index = stepOf(name);
    if (index >= 0) setCurrent(index);
    setFocusRequest({ name });
  }

  function clearError(name: string) {
    if (!errors[name]) return;
    setErrors(Object.fromEntries(Object.entries(errors).filter(([key]) => key !== name)));
  }

  async function save(saved: 'draft' | 'complete') {
    const found: Errors =
      saved === 'complete' ? { ...checkForm(form, cleaned, diaryValues).errors } : {};
    if (images.length > 0 && !confirmed) {
      found.imagesChecked = 'Check the pictures, then tick the box.';
    }
    if (needsReason && !reason.trim()) {
      found.changeReason = 'Say why you are changing completed data.';
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFailedSaves(failedSaves + 1);
      return;
    }
    if (wasComplete && !changed) {
      await navigate(recordPath);
      return;
    }

    setSaving(saved);
    const ok = await run(
      (service) =>
        service.saveSection(studyId, formKey, {
          saved,
          values: cleaned,
          ...(form.hasImages && { images }),
          ...(needsReason && { reason: reason.trim() }),
        }),
      saved === 'draft' ? 'Draft saved.' : `${label} saved.`,
    );
    setSaving(null);
    if (ok) {
      leaving.current = true;
      await navigate(recordPath);
    }
  }

  const stepStates = steps.map(({ title, fields }, index) => {
    const shown = fields.filter((field) => visible.includes(field));
    const finished = form.skippable
      ? shown.every(({ name }) => cleaned[name])
      : Object.keys(checkFields([{ title, fields }], values)).length === 0;
    return {
      title,
      problems: Object.keys(errors).filter((name) => stepOf(name) === index).length,
      done: fields.length > 0 ? finished : images.length > 0 && confirmed,
    };
  });

  const errorList = Object.entries(errors);
  const step = steps[current];

  return (
    <Page
      title={label}
      detail={
        <Typography variant="body2" color="textSecondary">
          {studyId}
        </Typography>
      }
      actions={
        <Link component={RouterLink} to={recordPath} variant="body2">
          Back to {studyId}
        </Link>
      }
    >
      <Card
        component="form"
        ref={container}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (locked) return;
          if (isLast || wasComplete) void save('complete');
          else goTo(current + 1);
        }}
        sx={{
          boxShadow: 'none',
          display: 'flex',
          flexDirection: 'column',
          flex: { md: '1 1 0' },
          minHeight: 0,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            flex: { md: '1 1 0' },
            minHeight: 0,
          }}
        >
          <StepList steps={stepStates} current={current} onChange={goTo} />
          <Box
            ref={body}
            sx={{
              flexGrow: 1,
              minWidth: 0,
              overflowY: { md: 'auto' },
              px: { xs: 2, md: 3 },
              py: 2,
            }}
          >
            {locked && (
              <Alert severity="info" role="note" sx={{ mb: 2, py: 0 }}>
                This record is in the database, so it can&apos;t be changed.
              </Alert>
            )}
            {original.unavailableReason && !locked && (
              <Alert severity="info" role="note" sx={{ mb: 2, py: 0 }}>
                Marked not available: {original.unavailableReason}. Saving this form will replace
                that.
              </Alert>
            )}
            {errorList.length > 0 && (
              <Alert severity="error" ref={summary} tabIndex={-1} sx={{ mb: 2, py: 0 }}>
                <strong>Fix these before saving:</strong>
                <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                  {errorList.slice(0, MAX_LISTED).map(([name, problem]) => (
                    <li key={name}>
                      <Link
                        component="button"
                        type="button"
                        sx={{ font: 'inherit', textAlign: 'left' }}
                        onClick={() => showProblem(name)}
                      >
                        {fieldLabel(form, name) ?? extraLabels[name]}: {problem}
                      </Link>
                    </li>
                  ))}
                </Box>
                {errorList.length > MAX_LISTED && `And ${errorList.length - MAX_LISTED} more.`}
              </Alert>
            )}
            {!locked && (
              <Box role="status">
                {warnings.map((warning) => (
                  <Alert key={warning} severity="warning" role="none" sx={{ mb: 1, py: 0 }}>
                    {warning}
                  </Alert>
                ))}
              </Box>
            )}
            <Typography
              variant="h2"
              tabIndex={-1}
              sx={{ fontSize: '1.0625rem', mb: 0.5, outline: 'none' }}
            >
              {step?.title}
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              Section {current + 1} of {steps.length}
              {form.skippable && '. She may skip any question, so leave refused answers blank.'}
            </Typography>
            {step && step.fields.length > 0 ? (
              <Box
                sx={{
                  display: 'grid',
                  columnGap: 3,
                  rowGap: 2,
                  gridTemplateColumns: {
                    xs: 'minmax(0, 1fr)',
                    sm: 'repeat(2, minmax(0, 1fr))',
                    lg: 'repeat(3, minmax(0, 1fr))',
                  },
                }}
              >
                {step.fields
                  .filter((field) => visible.includes(field))
                  .map((field) => {
                    const wide =
                      field.kind === 'multi' || (field.kind === 'text' && field.multiline === true);
                    return (
                      <Box key={field.name} sx={{ gridColumn: wide ? '1 / -1' : undefined }}>
                        <FieldInput
                          field={field}
                          value={values[field.name] ?? ''}
                          error={errors[field.name]}
                          disabled={locked || busy}
                          onChange={(value) => {
                            setValues({ ...values, [field.name]: value });
                            clearError(field.name);
                          }}
                        />
                      </Box>
                    );
                  })}
              </Box>
            ) : (
              <ImagePicker
                studyId={studyId}
                images={images}
                confirmed={confirmed}
                confirmError={errors.imagesChecked}
                disabled={locked || busy}
                onChange={setImages}
                onConfirm={(next) => {
                  setConfirmed(next);
                  if (next) clearError('imagesChecked');
                }}
              />
            )}
          </Box>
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
              name="changeReason"
              label="Reason for the change"
              size="small"
              value={reason}
              disabled={busy}
              error={Boolean(errors.changeReason)}
              helperText={errors.changeReason}
              onChange={(event) => {
                setReason(event.target.value);
                clearError('changeReason');
              }}
              slotProps={{ htmlInput: { maxLength: 300 } }}
              sx={{ flexGrow: 1, minWidth: 220, maxWidth: 420 }}
            />
          )}
          {form.skippable && !needsReason && (
            <Typography variant="body2" color="textSecondary">
              {unanswered} unanswered
            </Typography>
          )}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, ml: 'auto' }}>
            {!locked && !wasComplete && (
              <Button
                loading={saving === 'draft'}
                disabled={busy}
                onClick={() => void save('draft')}
              >
                Save draft
              </Button>
            )}
            {steps.length > 1 && (
              <Button
                variant="outlined"
                disabled={busy || current === 0}
                onClick={() => goTo(current - 1)}
              >
                Back
              </Button>
            )}
            {!isLast && (
              <Button
                variant={wasComplete || locked ? 'outlined' : 'contained'}
                disabled={busy}
                onClick={() => goTo(current + 1)}
              >
                Next
              </Button>
            )}
            {!locked && (isLast || wasComplete) && (
              <Button
                type="submit"
                variant="contained"
                loading={saving === 'complete'}
                disabled={busy}
              >
                {wasComplete ? 'Save changes' : 'Save as complete'}
              </Button>
            )}
          </Box>
        </Box>
      </Card>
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
