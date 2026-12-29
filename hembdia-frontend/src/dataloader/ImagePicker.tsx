import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useRef, useState } from 'react';
import type { UltrasoundImage } from './records';

const MAX_MB = 20;
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png' };

interface ImagePickerProps {
  studyId: string;
  images: UltrasoundImage[];
  confirmed: boolean;
  confirmError?: string;
  disabled: boolean;
  onChange: (images: UltrasoundImage[]) => void;
  onConfirm: (confirmed: boolean) => void;
}

/** Adds ultrasound pictures, and makes the user check that no name is visible on them. */
export function ImagePicker({
  studyId,
  images,
  confirmed,
  confirmError,
  disabled,
  onChange,
  onConfirm,
}: ImagePickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);

  function addFiles(files: File[]) {
    const rejected: string[] = [];
    const next = [...images];
    // File names are not repeated on screen or stored, because they may contain a name.
    files.forEach((file, index) => {
      const extension = TYPES[file.type];
      if (!extension) rejected.push(`File ${index + 1} is not a JPEG or PNG picture.`);
      else if (file.size > MAX_MB * 1024 * 1024) {
        rejected.push(`File ${index + 1} is larger than ${MAX_MB} MB.`);
      } else {
        const used = next.map(({ name }) => Number(/-(\d+)\.\w+$/.exec(name)?.[1] ?? 0));
        next.push({
          id: crypto.randomUUID(),
          name: `${studyId}-ultrasound-${Math.max(0, ...used) + 1}.${extension}`,
          url: URL.createObjectURL(file),
          file,
        });
      }
    });
    setProblems(rejected);
    if (next.length > images.length) {
      onChange(next);
      onConfirm(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
      {!disabled && (
        <>
          <Typography>
            Add JPEG or PNG pictures, up to {MAX_MB} MB each. Do not use DICOM files, because they
            contain the patient&apos;s details.
          </Typography>
          <Button variant="outlined" onClick={() => input.current?.click()}>
            Add pictures
          </Button>
          <input
            ref={input}
            type="file"
            accept={Object.keys(TYPES).join(',')}
            multiple
            hidden
            aria-label="Ultrasound pictures"
            onChange={(event) => {
              addFiles([...(event.target.files ?? [])]);
              event.target.value = '';
            }}
          />
        </>
      )}
      {problems.length > 0 && (
        <Alert severity="error">
          {problems.map((problem) => (
            <div key={problem}>{problem}</div>
          ))}
        </Alert>
      )}
      {images.length === 0 && <Typography color="textSecondary">No pictures added.</Typography>}
      {images.length > 0 && (
        <Box
          component="ul"
          sx={{
            listStyle: 'none',
            m: 0,
            p: 0,
            width: '100%',
            display: 'grid',
            gap: 2,
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          }}
        >
          {images.map(({ id, name, url }) => (
            <Box
              component="li"
              key={id}
              sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1.5 }}
            >
              <Box
                component="img"
                src={url}
                alt={`Preview of ${name}`}
                sx={{ width: '100%', height: 130, objectFit: 'contain', bgcolor: 'surface' }}
              />
              <Typography variant="body2" sx={{ overflowWrap: 'anywhere', my: 1 }}>
                {name}
              </Typography>
              <Button
                size="small"
                href={url}
                target="_blank"
                rel="noopener"
                aria-label={`Open ${name} full size`}
              >
                Open
              </Button>
              {!disabled && (
                <Button
                  size="small"
                  color="error"
                  aria-label={`Remove ${name}`}
                  onClick={() => onChange(images.filter((image) => image.id !== id))}
                >
                  Remove
                </Button>
              )}
            </Box>
          ))}
        </Box>
      )}
      {images.length > 0 && !disabled && (
        <Box>
          <FormControlLabel
            control={
              <Checkbox
                name="imagesChecked"
                checked={confirmed}
                onChange={(event) => onConfirm(event.target.checked)}
                slotProps={{ input: { 'aria-invalid': Boolean(confirmError) } }}
              />
            }
            label="I checked every picture. No name, birth date or hospital number is visible."
          />
          {confirmError && (
            <Typography variant="body2" color="error">
              {confirmError}
            </Typography>
          )}
        </Box>
      )}
    </Stack>
  );
}
