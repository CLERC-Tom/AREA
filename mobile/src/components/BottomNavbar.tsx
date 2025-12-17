import React, { useState, useEffect } from 'react';
import '../pages/theme/Home.css';
import { useHistory } from 'react-router-dom';
import { Keyboard } from '@capacitor/keyboard';
import { Capacitor } from '@capacitor/core';

interface BottomNavbarProps {
  active?: 'dashboard' | 'new' | 'profile';
}

const BottomNavbar: React.FC<BottomNavbarProps> = ({ active = 'dashboard' }) => {
  const history = useHistory();
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) { return; }

    let showHandle: any;
    let hideHandle: any;

    const setupListeners = async () => {
      showHandle = await Keyboard.addListener('keyboardWillShow', () => {
        setIsKeyboardVisible(true);
      });
      hideHandle = await Keyboard.addListener('keyboardWillHide', () => {
        setIsKeyboardVisible(false);
      });
    };

    setupListeners();

    return () => {
      if (showHandle) showHandle.remove();
      if (hideHandle) hideHandle.remove();
    };
  }, []);

  const handleNavigateToHome = () => {
    history.push('/home', 'none');
  };

  const handleNavigateToChooseMode = () => {
    history.push('/createworkflow', 'none');
  };

  const handleNavigateToProfile = () => {
    history.push('/profile', 'none');
  };

  return (
    <div
      className="bottom-nav"
      role="navigation"
      aria-label="Bottom navigation"
      style={{ display: isKeyboardVisible ? 'none' : 'flex' }}
    >
      <div
        className={`nav-item ${active === 'dashboard' ? 'active' : ''}`}
        aria-label="Dashboard"
        onClick={handleNavigateToHome}
        style={{ cursor: 'pointer' }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/>
        </svg>
      </div>
      <div
        className={`nav-item ${active === 'new' ? 'active' : ''}`}
        aria-label="New"
        onClick={handleNavigateToChooseMode}
        style={{ cursor: 'pointer' }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
        </svg>
      </div>
      <div
        className={`nav-item ${active === 'profile' ? 'active' : ''}`}
        aria-label="Profile"
        onClick={handleNavigateToProfile}
        style={{ cursor: 'pointer' }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" role="img" aria-label="Paramètres">
          <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.5 2h-3a.5.5 0 0 0-.5.42l-.36 2.54c-.58.24-1.12.56-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.48a.5.5 0 0 0 .12.64L4.86 10.7c-.04.31-.06.63-.06.94s.02.63.06.94L2.83 14.16a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.68.22l2.39-.96c.5.38 1.05.7 1.63.94l.36 2.54c.05.26.26.42.5.42h3c.24 0 .45-.16.5-.42l.36-2.54c.58-.24 1.13-.56 1.63-.94l2.39.96c.25.1.54.02.68-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.07-1.22zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z" />
        </svg>
      </div>
    </div>
  );
};

export default BottomNavbar;
