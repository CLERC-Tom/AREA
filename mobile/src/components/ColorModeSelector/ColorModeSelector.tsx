import React, { useEffect } from 'react';
import { useColorMode, ColorMode } from '../../contexts/ColorModeContext';
import { useTheme } from '../../contexts/ThemeContext';
import './ColorModeSelector.css';

interface ColorModeOption {
  id: ColorMode;
  name: string;
  description: string;
  colors: string[];
}

const colorModeOptions: ColorModeOption[] = [
  {
    id: 'normal',
    name: 'Normal',
    description: 'Standard colors',
    colors: ['#1DB954', '#EA4335', '#5865F2'],
  },
  {
    id: 'protanopia',
    name: 'Protanopia',
    description: 'Red-blind',
    colors: ['#C9A227', '#7D7D00', '#0070C0'],
  },
  {
    id: 'deuteranopia',
    name: 'Deuteranopia',
    description: 'Green-blind',
    colors: ['#E5B000', '#B37700', '#0080FF'],
  },
  {
    id: 'tritanopia',
    name: 'Tritanopia',
    description: 'Blue-blind',
    colors: ['#00D9A3', '#FF5757', '#FF0080'],
  },
  {
    id: 'contrast',
    name: 'High Contrast',
    description: 'Maximum visibility',
    colors: ['#000000', '#FFFFFF', '#FFFF00'],
  },
];

const ColorModeSelector: React.FC = () => {
  const { colorMode, setColorMode } = useColorMode();
  const { theme } = useTheme();

  // Réinitialiser à 'normal' si on passe en dark mode avec 'contrast' actif
  useEffect(() => {
    if (theme === 'dark' && colorMode === 'contrast') {
      console.log('Switching from contrast to normal because theme is dark');
      setColorMode('normal');
    }
  }, [theme, colorMode, setColorMode]);

  const handleModeChange = (mode: ColorMode) => {
    console.log('Changing color mode from', colorMode, 'to', mode);
    setColorMode(mode);
    setTimeout(() => {
      const currentMode = document.documentElement.getAttribute('data-color-mode');
      console.log('Document data-color-mode:', currentMode);
    }, 100);
  };

  // Filtrer les options : cacher "High Contrast" en dark mode
  const availableOptions = colorModeOptions.filter(option => {
    if (option.id === 'contrast' && theme === 'dark') {
      return false;
    }
    return true;
  });

  return (
    <div className="color-mode-section">
      <div className="accessibility-header">
        <div>
          <h3 className="accessibility-title">Accessibility Settings</h3>
          <p className="accessibility-subtitle">Choose a color mode that works best for you</p>
          <p style={{ fontSize: '0.8rem', color: '#666', marginTop: '8px' }}>
            Current mode: <strong>{colorMode}</strong> | Theme: <strong>{theme}</strong>
          </p>
        </div>
      </div>
      <div className="color-modes-grid">
        {availableOptions.map((option) => (
          <div
            key={option.id}
            className={`color-mode-option ${colorMode === option.id ? 'active' : ''}`}
            onClick={() => handleModeChange(option.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleModeChange(option.id);
              }
            }}
            aria-label={`Select ${option.name} color mode`}
            aria-pressed={colorMode === option.id}
          >
            <div className="mode-preview">
              {option.colors.map((color, index) => (
                <div
                  key={index}
                  className="color-dot"
                  style={{
                    background: color,
                    borderColor: color === '#FFFFFF' ? '#000' : 'rgba(0,0,0,0.1)'
                  }}
                />
              ))}
            </div>
            <div className="mode-name">{option.name}</div>
            <div className="mode-description">{option.description}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ColorModeSelector;