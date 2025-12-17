import React from 'react';

type PasswordToggleProps = {
  show: boolean;
  onToggle: () => void;
  ariaLabelBase?: string;
  className?: string;
};

const PasswordToggle: React.FC<PasswordToggleProps> = ({ show, onToggle, ariaLabelBase = 'Afficher le mot de passe', className }) => {
  return (
    <button
      type="button"
      className={className ? `password-toggle ${className}` : 'password-toggle'}
      aria-label={show ? `Cacher le mot de passe` : ariaLabelBase}
      onClick={onToggle}
    >
      {show ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" stroke="#111827" strokeWidth="1.2" fill="none"/>
          <path d="M12 9a3 3 0 100 6 3 3 0 000-6z" stroke="#111827" strokeWidth="1.2" fill="none"/>
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 3l18 18" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M10.58 10.58A3 3 0 0013.42 13.42" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M9.88 5.45A10.94 10.94 0 0121 12s-4 7-10 7a10.94 10.94 0 01-6.1-1.95" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )}
    </button>
  );
};

export default PasswordToggle;
