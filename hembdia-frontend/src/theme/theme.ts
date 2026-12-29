import { createTheme } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    /** Border for controls on white. Meets the 3:1 contrast rule. */
    outline: string;
    /** Very light grey behind cards. */
    surface: string;
    /** Background of the side menu. Its text is always white. */
    menu: string;
  }
  interface PaletteOptions {
    outline: string;
    surface: string;
    menu: string;
  }
}

const light = {
  primary: '#1F3A5F',
  onPrimary: '#FFFFFF',
  text: '#1B2430',
  mutedText: '#4A5666',
  paper: '#FFFFFF',
  divider: '#E6E9ED',
  outline: '#747775',
  surface: '#F5F7F9',
  menu: '#1F3A5F',
};

const dark: typeof light = {
  primary: '#9DBCE6',
  onPrimary: '#0E1A2B',
  text: '#E8ECF1',
  mutedText: '#A9B4C2',
  paper: '#1A2330',
  divider: '#2E3A4A',
  outline: '#8A97A8',
  surface: '#111823',
  menu: '#16263E',
};

const sage = { main: '#90ADA3', contrastText: '#1B2430' };

const buildTheme = (mode: 'light' | 'dark', colours: typeof light) =>
  createTheme({
    palette: {
      mode,
      primary: { main: colours.primary, contrastText: colours.onPrimary },
      // Sage is too pale for text or outlines on white. Use it as decoration or on navy.
      secondary: sage,
      text: { primary: colours.text, secondary: colours.mutedText },
      background: { default: colours.paper, paper: colours.paper },
      divider: colours.divider,
      outline: colours.outline,
      surface: colours.surface,
      menu: colours.menu,
    },
    // 900px is where the login page changes from one column to two.
    breakpoints: { values: { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 } },
    shape: { borderRadius: 6 },
    typography: {
      // System fonts only, so nothing loads from a third party.
      fontFamily: 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      h1: { fontSize: '1.75rem', fontWeight: 600, lineHeight: 1.3 },
      h2: { fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.4 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiButtonBase: {
        styleOverrides: {
          root: {
            '&.Mui-focusVisible': {
              outline: `3px solid ${colours.primary}`,
              outlineOffset: 2,
            },
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { minHeight: 44 } },
      },
      MuiOutlinedInput: {
        styleOverrides: { notchedOutline: { borderColor: colours.outline } },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            border: `1px solid ${colours.divider}`,
            borderRadius: 12,
            boxShadow: '0 8px 28px rgb(31 58 95 / 10%)',
          },
        },
      },
    },
  });

export const theme = buildTheme('light', light);
export const darkTheme = buildTheme('dark', dark);
