import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { forms } from '../dataloader/forms';
import type { ParticipantRecord, UltrasoundImage } from '../dataloader/records';
import { Answers } from './FormAnswers';

const ZOOMS = [100, 150, 200, 300];

/** The ultrasound pictures beside the sonographer's findings. */
export function ScanPictures({ record }: { record: ParticipantRecord }) {
  const { values = {}, images = [], unavailableReason } = record.sections.ultrasound;
  const [open, setOpen] = useState<UltrasoundImage | null>(null);
  const [zoom, setZoom] = useState(0);

  if (unavailableReason) return <Typography>Not available: {unavailableReason}.</Typography>;

  return (
    <>
      {images.length === 0 && (
        <Typography color="textSecondary" sx={{ mb: 2 }}>
          No pictures were added.
        </Typography>
      )}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: images.length ? 2 : 0 }}>
        {images.map((image) => (
          <ButtonBase
            key={image.id}
            onClick={() => {
              setZoom(0);
              setOpen(image);
            }}
            aria-label={`Click to enlarge ${image.name}`}
            sx={{
              display: 'block',
              width: 220,
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
              overflow: 'hidden',
              '&:hover': { borderColor: 'primary.main' },
            }}
          >
            <Box
              component="img"
              src={image.url}
              alt=""
              sx={{ display: 'block', width: '100%', height: 150, objectFit: 'contain' }}
            />
            <Typography component="span" variant="body2" sx={{ display: 'block', py: 0.75 }}>
              Click to enlarge
            </Typography>
          </ButtonBase>
        ))}
      </Box>
      <Answers groups={forms.ultrasound.groups} values={values} />
      {open && (
        <Dialog open onClose={() => setOpen(null)} maxWidth="lg" fullWidth aria-labelledby="scan">
          <DialogTitle id="scan">{open.name}</DialogTitle>
          <DialogContent tabIndex={0} sx={{ height: '65vh' }}>
            <Box
              component="img"
              src={open.url}
              alt={`Ultrasound picture ${open.name}`}
              sx={{
                display: 'block',
                width: `${ZOOMS[zoom]}%`,
                height: `${ZOOMS[zoom]}%`,
                maxWidth: 'none',
                objectFit: 'contain',
              }}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3 }}>
            <Typography role="status" variant="body2" sx={{ mr: 'auto' }}>
              Zoom {ZOOMS[zoom]}%
            </Typography>
            <Button disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>
              Zoom out
            </Button>
            <Button disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>
              Zoom in
            </Button>
            <Button variant="contained" onClick={() => setOpen(null)}>
              Close
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}
