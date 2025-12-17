import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type ColorMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'contrast';

interface ColorModeContextType {
  colorMode: ColorMode;
  setColorMode: (mode: ColorMode) => void;
}

const ColorModeContext = createContext<ColorModeContextType | undefined>(undefined);

export const useColorMode = () => {
  const context = useContext(ColorModeContext);
  if (!context) {
    throw new Error('useColorMode must be used within a ColorModeProvider');
  }
  return context;
};

interface ColorModeProviderProps {
  children: ReactNode;
}

export const ColorModeProvider: React.FC<ColorModeProviderProps> = ({ children }) => {
  const [colorMode, setColorModeState] = useState<ColorMode>(() => {
    // Charger le mode depuis localStorage au démarrage
    const savedMode = localStorage.getItem('colorMode');
    return (savedMode as ColorMode) || 'normal';
  });

  useEffect(() => {
    // Appliquer le mode au document
    document.documentElement.setAttribute('data-color-mode', colorMode);
    
    // Sauvegarder dans localStorage
    localStorage.setItem('colorMode', colorMode);
  }, [colorMode]);

  const setColorMode = (mode: ColorMode) => {
    setColorModeState(mode);
  };

  return (
    <ColorModeContext.Provider value={{ colorMode, setColorMode }}>
      {children}
    </ColorModeContext.Provider>
  );
};