import SvgIcon from '@mui/material/SvgIcon';

/** Simple line icons drawn for this app, so no icon package is needed. */
const paths = {
  overview: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
  participants:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.5 6.5 0 0 1 3.5 5.5',
  issues: 'M12 4 2.8 19.5h18.4zM12 10v4M12 16.8v.2',
  import: 'M12 4v11M7.5 10.5 12 15l4.500-4.500M4 16v4h16v-4',
  bell: 'M6 10a6 6 0 0 1 12 0c0 6 2.500 7 2.500 7h-17S6 16 6 10M10 20.500h4',
  check: 'M5 12.500 10 17.500 19 7',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2',
  comment: 'M4 5h16v11h-8l-5 4v-4H4zM8 9h8M8 12h5',
  flask:
    'M9 3h6M10 3v6L4.500 19a1.300 1.300 0 0 0 1.200 2h12.600a1.300 1.300 0 0 0 1.200-2L14 9V3M7 15h10',
  send: 'M21 3 10 14M21 3l-7 18-4-7-7-4z',
  plus: 'M12 5v14M5 12h14',
  down: 'M6 9l6 6 6-6',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400',
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <SvgIcon sx={{ fontSize: size, fill: 'none' }} viewBox="0 0 24 24">
      <path
        d={paths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </SvgIcon>
  );
}
