import { ThemeProvider as StyledThemeProvider, createGlobalStyle } from 'styled-components';
import { useState, useEffect } from 'react';

declare module 'styled-components' {
  export interface DefaultTheme {
    background: string;
    text: string;
    primary: string;
    cardBackground: string;
    cardShadow: string;
  }
}

const lightTheme = {
  background: '#f5f5f5',
  text: '#111111',
  primary: '#0066ff',
  cardBackground: 'rgba(255,255,255,0.8)',
  cardShadow: '0 4px 12px rgba(0,0,0,0.1)',
};

const darkTheme = {
  background: '#111111',
  text: '#eeeeee',
  primary: '#ff6600',
  cardBackground: 'rgba(0,0,0,0.6)',
  cardShadow: '0 4px 12px rgba(0,0,0,0.6)',
};

const GlobalStyle = createGlobalStyle`
  body {
    margin: 0;
    font-family: 'Inter', sans-serif;
    background: ${({ theme }) => theme.background};
    color: ${({ theme }) => theme.text};
    transition: background 0.3s ease, color 0.3s ease;
  }
  a { color: ${({ theme }) => theme.primary}; }
`;

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setTheme] = useState(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? darkTheme : lightTheme,
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setTheme(e.matches ? darkTheme : lightTheme);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  return (
    <StyledThemeProvider theme={theme}>
      <GlobalStyle />
      {children}
    </StyledThemeProvider>
  );
};
