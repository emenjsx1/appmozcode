import { useTheme as useNextTheme } from "next-themes";
import * as React from "react";

export function useTheme() {
  const { theme, setTheme } = useNextTheme();

  const toggleTheme = React.useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  return {
    theme,
    setTheme,
    toggleTheme,
  };
}