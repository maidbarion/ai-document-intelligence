"use client";

import type { ReactNode } from "react";
import CssBaseline from "@mui/material/CssBaseline";
import { brandColors } from "./brand";
import { createTheme, ThemeProvider } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: brandColors.navy, contrastText: brandColors.white },
    secondary: { main: brandColors.blue, light: brandColors.paleBlue },
    background: { default: "#f4f6fa", paper: brandColors.white },
    text: { primary: "#172842", secondary: "#516178", disabled: "#5c6b80" },
    divider: "#dbe2ed",
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    h1: {
      fontSize: "clamp(1.85rem, 4vw, 2.5rem)",
      fontWeight: 750,
      letterSpacing: "-0.045em",
    },
    h2: { fontSize: "1.25rem", fontWeight: 700, letterSpacing: "-0.025em" },
    button: { fontWeight: 650, textTransform: "none" },
  },
  components: {
    MuiButtonBase: {
      styleOverrides: {
        root: ({ theme }) => ({
          "&.Mui-focusVisible": {
            outline: `2px solid ${theme.palette.secondary.main}`,
            outlineOffset: -3,
          },
          "&.MuiButton-contained.Mui-focusVisible": {
            outlineColor: theme.palette.primary.contrastText,
          },
        }),
      },
    },
  },
});

export function AppTheme({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
