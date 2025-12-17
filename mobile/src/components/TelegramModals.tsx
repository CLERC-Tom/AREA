import React from 'react';

interface TelegramModalsProps {
  telegramStep: 'phone' | 'code' | null;
  telegramPhone: string;
  telegramCode: string;
  telegramLoading: boolean;
  onPhoneChange: (phone: string) => void;
  onCodeChange: (code: string) => void;
  onSendCode: () => void;
  onVerifyCode: () => void;
  onClose: () => void;
}

const TelegramModals: React.FC<TelegramModalsProps> = ({
  telegramStep,
  telegramPhone,
  telegramCode,
  telegramLoading,
  onPhoneChange,
  onCodeChange,
  onSendCode,
  onVerifyCode,
  onClose,
}) => {
  if (!telegramStep) return null;

  return (
    <>
      {/* Modal Telegram - Étape 1 : Téléphone */}
      {telegramStep === 'phone' && (
        <div
          className="confirm-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          aria-modal="true"
          role="dialog"
        >
          <div className="confirm-modal confirm-bubble">
            <button
              type="button"
              className="confirm-close"
              aria-label="Close"
              onClick={onClose}
            >
              ×
            </button>
            <h3 className="confirm-title">Connect to Telegram</h3>
            <p className="confirm-text" style={{ marginBottom: '20px' }}>
              Enter your phone number with country code
            </p>
            <div className="form-group">
              <input
                type="tel"
                className="form-input"
                placeholder='+33'
                value={telegramPhone}
                onChange={(e) => onPhoneChange(e.target.value)}
                disabled={telegramLoading}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !telegramLoading) {
                    onSendCode();
                  }
                }}
              />
            </div>
            <div className="confirm-actions">
              <button
                className="confirm-cancel"
                type="button"
                onClick={onClose}
                disabled={telegramLoading}
              >
                Cancel
              </button>
              <button
                className="confirm-danger"
                type="button"
                onClick={onSendCode}
                disabled={telegramLoading}
              >
                {telegramLoading ? 'Sending...' : 'Send Code'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Telegram - Étape 2 : Code de vérification */}
      {telegramStep === 'code' && (
        <div
          className="confirm-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          aria-modal="true"
          role="dialog"
        >
          <div className="confirm-modal confirm-bubble">
            <button
              type="button"
              className="confirm-close"
              aria-label="Close"
              onClick={onClose}
            >
              ×
            </button>
            <h3 className="confirm-title">Verify Telegram Code</h3>
            <p className="confirm-text" style={{ marginBottom: '20px' }}>
              Enter the verification code sent to <b>{telegramPhone}</b>
            </p>
            <div className="form-group">
              <input
                type="text"
                className="form-input"
                value={telegramCode}
                onChange={(e) => onCodeChange(e.target.value)}
                disabled={telegramLoading}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !telegramLoading) {
                    onVerifyCode();
                  }
                }}
              />
            </div>
            <div className="confirm-actions">
              <button
                className="confirm-cancel"
                type="button"
                onClick={onClose}
                disabled={telegramLoading}
              >
                Cancel
              </button>
              <button
                className="confirm-danger"
                type="button"
                onClick={onVerifyCode}
                disabled={telegramLoading}
              >
                {telegramLoading ? 'Verifying...' : 'Verify'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TelegramModals;
