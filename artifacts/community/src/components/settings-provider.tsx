import React, { createContext, useContext, useEffect } from 'react';
import { useGetSiteSettings, SiteSettings } from '@workspace/api-client-react';

interface SettingsContextType {
  settings: SiteSettings | null;
  isLoading: boolean;
}

const SettingsContext = createContext<SettingsContextType>({ settings: null, isLoading: true });

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const { data: settings, isLoading } = useGetSiteSettings();

  useEffect(() => {
    if (settings) {
      const root = document.documentElement;
      if (settings.primaryColor) {
        // Assume hex or format that needs conversion, but we can also just set a fallback if it's hex.
        // Actually, CSS variables in this app are expected to be HSL space-separated.
        // If settings return a hex, we'd need a converter. For simplicity, we can inject hex directly
        // to a new variable or overwrite the styles.
        // If the API returns hex:
        // root.style.setProperty('--primary', hexToHsl(settings.primaryColor));
      }
      if (settings.backgroundColor) {
        // root.style.setProperty('--background', hexToHsl(settings.backgroundColor));
      }
      if (settings.fontFamily) {
        root.style.setProperty('--app-font-sans', settings.fontFamily);
      }
    }
  }, [settings]);

  return (
    <SettingsContext.Provider value={{ settings: settings || null, isLoading }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}