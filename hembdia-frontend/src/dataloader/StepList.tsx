import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import TextField from '@mui/material/TextField';
import { HiddenText } from './HiddenText';
import { Icon } from './Icon';

export interface Step {
  title: string;
  /** How many answers have problems. */
  problems: number;
  done: boolean;
}

interface StepListProps {
  steps: Step[];
  current: number;
  onChange: (index: number) => void;
}

const describe = ({ problems, done }: Step) =>
  problems > 0 ? `${problems} to fix` : done ? 'done' : 'not finished';

/** The parts of a form: a list at the side, or a menu on narrow screens. */
export function StepList({ steps, current, onChange }: StepListProps) {
  return (
    <>
      <TextField
        select
        size="small"
        label="Form section"
        id="form-section"
        value={current}
        onChange={(event) => onChange(Number(event.target.value))}
        slotProps={{ select: { native: true } }}
        sx={{ display: { md: 'none' }, m: 1.5 }}
      >
        {steps.map((step, index) => (
          <option key={step.title} value={index}>
            {index + 1}. {step.title} ({describe(step)})
          </option>
        ))}
      </TextField>
      <Box
        component="nav"
        aria-label="Form sections"
        sx={{
          display: { xs: 'none', md: 'block' },
          width: 218,
          flexShrink: 0,
          overflowY: 'auto',
          borderRight: 1,
          borderColor: 'divider',
          p: 1,
        }}
      >
        {steps.map((step, index) => {
          const active = index === current;
          return (
            <ButtonBase
              key={step.title}
              aria-current={active ? 'step' : undefined}
              onClick={() => onChange(index)}
              sx={{
                position: 'relative',
                display: 'flex',
                justifyContent: 'flex-start',
                gap: 1.25,
                width: '100%',
                minHeight: 34,
                px: 1,
                borderRadius: 1,
                textAlign: 'left',
                fontSize: '0.875rem',
                fontWeight: active ? 600 : 400,
                bgcolor: active ? 'surface' : undefined,
                transition: 'background-color 120ms',
                '&:hover': { bgcolor: 'surface' },
              }}
            >
              <Box
                component="span"
                aria-hidden
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 22,
                  height: 22,
                  flexShrink: 0,
                  borderRadius: '50%',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  ...(step.problems > 0
                    ? { bgcolor: 'error.main', color: 'error.contrastText' }
                    : step.done
                      ? { bgcolor: 'success.main', color: 'success.contrastText' }
                      : active
                        ? { bgcolor: 'primary.main', color: 'primary.contrastText' }
                        : { bgcolor: 'divider', color: 'text.primary' }),
                }}
              >
                {step.problems > 0 ? '!' : step.done ? <Icon name="check" size={14} /> : index + 1}
              </Box>
              <span>
                {step.title}
                <HiddenText>{`, ${describe(step)}`}</HiddenText>
              </span>
            </ButtonBase>
          );
        })}
      </Box>
    </>
  );
}
