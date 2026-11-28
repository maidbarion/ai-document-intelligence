"use client";

import type { ReactNode } from "react";
import CssBaseline from "@mui/material/CssBaseline";
import { createTheme, ThemeProvider } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#152a48", contrastText: "#ffffff" },
    secondary: { main: "#245bbc", light: "#edf4ff" },
    background: { default: "#f4f6fa", paper: "#ffffff" },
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
