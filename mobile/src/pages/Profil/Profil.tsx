import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { IonPage, IonContent } from '@ionic/react';
import { useLocation } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import Header from '../../components/Header';
import BottomNavbar from '../../components/BottomNavbar';
import { useAuth } from '../../contexts/AuthContext';
import '../theme/Profil.css';
import { getSpotifyUserInfo,
  getSpotifyLoginUrl,
  checkUserAuthentication,
  disconnectSpotify,
  getDiscordUserInfo,
  getDiscordLoginUrl,
  disconnectDiscord,
  getYouTubeUserInfo,
  getYouTubeLoginUrl,
  disconnectYouTube,
  getTelegramUserInfo,
  sendTelegramCode,
  verifyTelegramCode,
  disconnectTelegram,
  fetchServices
} from '../../servicesAPI';

import ColorModeSelector from '../../components/ColorModeSelector/ColorModeSelector';
import TelegramModals from '../../components/TelegramModals';

interface ServiceData {
  key: string;
  logo: string;
  name: string;
  username: string;
  connected: boolean;
  defaultUsername: string;
  needAuth: boolean;
}

interface ServiceItemProps {
  logo: string;
  name: string;
  username: string;
  connected: boolean;
  onToggleRequest: () => void;
}

const ServiceItem: React.FC<ServiceItemProps> = ({
  logo,
  name,
  username,
  connected,
  onToggleRequest,
}) => (
  <div className={`service-card ${connected ? 'connected' : 'disconnected'}`}>
    <div className="service-card-header">
      <img src={logo} alt={`${name} logo`} className="service-logo" />
      <div className="service-badge">
        {connected ? (
          <span className="badge-connected">Connected</span>
        ) : (
          <span className="badge-disconnected">Not Connected</span>
        )}
      </div>
    </div>
    <div className="service-card-body">
      <h3 className="service-name">{name}</h3>
      {connected && username && (
        <p className="service-username">{username}</p>
      )}
    </div>
    <div className="service-card-footer">
      {connected ? (
        <button className="btn-service-disconnect" onClick={onToggleRequest}>
          Log out
        </button>
      ) : (
        <button className="btn-service-connect" onClick={onToggleRequest}>
          log in
        </button>
      )}
    </div>
  </div>
);

const Profil: React.FC = () => {
  const location = useLocation();
  const { user } = useAuth();
  const queryParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [services, setServices] = useState<ServiceData[]>([]);
  const [pendingDisconnectKey, setPendingDisconnectKey] = useState<string | null>(null);
  const [telegramPhone, setTelegramPhone] = useState('');
  const [telegramCode, setTelegramCode] = useState('');
  const [telegramStep, setTelegramStep] = useState<'phone' | 'code' | null>(null);
  const [telegramLoading, setTelegramLoading] = useState(false);

  const toggleService = (key: string, username: string = '') => {
    setServices(prev =>
      prev.map(s =>
        s.key === key
          ? {
              ...s,
              connected: !s.connected,
              username: !s.connected ? username || s.defaultUsername : '',
            }
          : s
      )
    );
  };

  // Fonctions pour gérer le flux de connexion Telegram
  const handleTelegramSendCode = async () => {
    if (!telegramPhone.trim()) {
      setError('Veuillez entrer votre numéro de téléphone');
      return;
    }

    setTelegramLoading(true);
    setError(null);

    try {
      await sendTelegramCode(telegramPhone);
      setTelegramStep('code');
      setSuccessMessage('Code de vérification envoyé !');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'envoi du code');
      console.error('Telegram send code error:', err);
    } finally {
      setTelegramLoading(false);
    }
  };

  const handleTelegramVerifyCode = async () => {
    if (!telegramCode.trim()) {
      setError('Veuillez entrer le code de vérification');
      return;
    }

    setTelegramLoading(true);
    setError(null);

    try {
      const result = await verifyTelegramCode(telegramPhone, telegramCode);
      if (result.success) {
        const displayName = result.user.username
          ? `@${result.user.username}`
          : `${result.user.first_name || ''} ${result.user.last_name || ''}`.trim() || 'Utilisateur Telegram';
        setServices(prev =>
          prev.map(s =>
            s.key === 'telegram'
              ? { ...s, connected: true, username: displayName }
              : s
          )
        );

        setSuccessMessage('Telegram connecté avec succès !');
        setTimeout(() => setSuccessMessage(null), 3000);
        setTelegramStep(null);
        setTelegramPhone('');
        setTelegramCode('');
      }
    } catch (err: any) {
      setError(err.message || 'Code de vérification invalide');
      console.error('Telegram verify code error:', err);
    } finally {
      setTelegramLoading(false);
    }
  };

  const closeTelegramModal = () => {
    setTelegramStep(null);
    setTelegramPhone('');
    setTelegramCode('');
    setError(null);
  };

  const requestToggle = async (service: ServiceData) => {
    if (service.connected) {
      setPendingDisconnectKey(service.key);
    } else {
      if (service.key === 'spotify') {
        try {
          // Vérifier d'abord que l'utilisateur est connecté
          const userAuth = await checkUserAuthentication();
          if (!userAuth) {
            setError('Vous devez être connecté pour lier un service');
            return;
          }
          // Redirection vers l'authentification Spotify
          const spotifyLoginUrl = getSpotifyLoginUrl(location.pathname);
          window.location.href = spotifyLoginUrl;
        } catch (err) {
          setError('Erreur lors de la connexion à Spotify');
          console.error('Spotify connection error:', err);
        }
      } else if (service.key === 'discord') {
        try {
          // Vérifier d'abord que l'utilisateur est connecté
          const userAuth = await checkUserAuthentication();
          if (!userAuth) {
            setError('Vous devez être connecté pour lier un service');
            return;
          }
          // Redirection vers l'authentification Discord
          const discordLoginUrl = getDiscordLoginUrl(location.pathname);
          window.location.href = discordLoginUrl;
        } catch (err) {
          setError('Erreur lors de la connexion à Discord');
          console.error('Discord connection error:', err);
        }
      } else if (service.key === 'youtube') {
        try {
          const userAuth = await checkUserAuthentication();
          if (!userAuth) {
            setError('Vous devez être connecté pour lier un service');
            return;
          }
          const youtubeLoginUrl = getYouTubeLoginUrl(location.pathname);
          window.location.href = youtubeLoginUrl;
        } catch (err) {
          setError('Erreur lors de la connexion à YouTube');
          console.error('YouTube connection error:', err);
        }
      } else if (service.key === 'telegram') {
        try {
          const userAuth = await checkUserAuthentication();
          if (!userAuth) {
            setError('Vous devez être connecté pour lier un service');
            return;
          }
          setTelegramStep('phone');
          setTelegramPhone('');
          setTelegramCode('');
        } catch (err) {
          setError('Erreur lors de la connexion à Telegram');
          console.error('Telegram connection error:', err);
        }
      } else {
        toggleService(service.key);
      }
    }
  };

  const confirmDisconnect = async () => {
    if (pendingDisconnectKey) {
      try {
        if (pendingDisconnectKey === 'spotify') {
          await disconnectSpotify();
          setServices(prev =>
            prev.map(s =>
              s.key === 'spotify'
                ? { ...s, connected: false, username: '' }
                : s
            )
          );
        } else if (pendingDisconnectKey === 'discord') {
          await disconnectDiscord();
          setServices(prev =>
            prev.map(s =>
              s.key === 'discord'
                ? { ...s, connected: false, username: '' }
                : s
            )
          );
        } else if (pendingDisconnectKey === 'youtube') {
          await disconnectYouTube();
          setServices(prev =>
            prev.map(s =>
              s.key === 'youtube'
                ? { ...s, connected: false, username: '' }
                : s
            )
          );
        } else if (pendingDisconnectKey === 'telegram') {
          await disconnectTelegram();
          setServices(prev =>
            prev.map(s =>
              s.key === 'telegram'
                ? { ...s, connected: false, username: '' }
                : s
            )
          );
        } else {
          toggleService(pendingDisconnectKey);
        }
        setPendingDisconnectKey(null);
      } catch (err) {
        setError('Erreur lors de la déconnexion du service');
        console.error('Disconnect error:', err);
      }
    }
  };

  const cancelDisconnect = () => setPendingDisconnectKey(null);

  const openTelegramBot = () => {
    const isMobileOrApp = Capacitor.isNativePlatform() || /Mobi|Android/i.test(navigator.userAgent);
    const telegramBotUrl = isMobileOrApp 
      ? 'tg://resolve?domain=Moktarea_bot'
      : 'https://t.me/Moktarea_bot';
    
    window.open(telegramBotUrl, '_blank');
  };

  const escHandler = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelDisconnect();
    },
    []
  );

  useEffect(() => {
    if (pendingDisconnectKey) {
      document.addEventListener('keydown', escHandler);
      document.body.style.overflow = 'hidden';
    } else {
      document.removeEventListener('keydown', escHandler);
      document.body.style.overflow = '';
    }
    return () => {
      document.removeEventListener('keydown', escHandler);
      document.body.style.overflow = '';
    };
  }, [pendingDisconnectKey, escHandler]);

  const handleChangePassword = () => {
    console.log('Changement de mot de passe...');
  };

  const loadConnectedServices = async () => {
    try {
      setLoading(true);
      setError(null);

      const servicesData = await fetchServices();
      console.log('Services from DB:', servicesData);

      const formattedServices: ServiceData[] = servicesData
        .filter((service: any) => service.need_auth === true)
        .map((service: any) => ({
          key: service.name.toLowerCase(),
          logo: service.icon_url || '/Logo-AREA.png',
          name: service.name,
          username: '',
          connected: false,
          defaultUsername: '',
          needAuth: service.need_auth,
        }));

      setServices(formattedServices);

      const spotifyUser = await getSpotifyUserInfo();
      if (spotifyUser && spotifyUser.connected) {
        setServices(prev =>
          prev.map(s =>
            s.key === 'spotify'
              ? { ...s, connected: true, username: spotifyUser.display_name || spotifyUser.email || 'Utilisateur Spotify' }
              : s
          )
        );
      }

      const discordUser = await getDiscordUserInfo();
      if (discordUser && discordUser.connected) {
        setServices(prev =>
          prev.map(s =>
            s.key === 'discord'
              ? { ...s, connected: true, username: discordUser.username ? `${discordUser.username}#${discordUser.discriminator}` : discordUser.email || 'Utilisateur Discord' }
              : s
          )
        );
      }

      const youtubeUser = await getYouTubeUserInfo();
      if (youtubeUser && youtubeUser.connected) {
        setServices(prev =>
          prev.map(s =>
            s.key === 'youtube'
              ? { ...s, connected: true, username: youtubeUser.channel_name || youtubeUser.name || youtubeUser.email || 'Utilisateur YouTube' }
              : s
          )
        );
      }

      const telegramUser = await getTelegramUserInfo();
      if (telegramUser && telegramUser.id) {
        const displayName = telegramUser.username
          ? `@${telegramUser.username}`
          : `${telegramUser.first_name || ''} ${telegramUser.last_name || ''}`.trim() || 'Utilisateur Telegram';
        setServices(prev =>
          prev.map(s =>
            s.key === 'telegram'
              ? { ...s, connected: true, username: displayName }
              : s
          )
        );
      }
    } catch (err) {
      console.error('Error loading connected services:', err);
      setError('Erreur lors du chargement des services connectés');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConnectedServices();
  }, []);

  useEffect(() => {
    if (queryParams.get('spotify_success') === '1' || queryParams.get('discord_success') === '1' || queryParams.get('youtube_success') === '1' || window.location.pathname.includes('/callback')) {
      (async () => {
        try {
          const spotifyUser = await getSpotifyUserInfo();
          if (spotifyUser && spotifyUser.connected) {
            setServices(prev =>
              prev.map(s =>
                s.key === 'spotify'
                  ? { ...s, connected: true, username: spotifyUser.display_name || spotifyUser.email || 'Utilisateur Spotify' }
                  : s
              )
            );
          }

          const discordUser = await getDiscordUserInfo();
          if (discordUser && discordUser.connected) {
            setServices(prev =>
              prev.map(s =>
                s.key === 'discord'
                  ? { ...s, connected: true, username: discordUser.username ? `${discordUser.username}#${discordUser.discriminator}` : discordUser.email || 'Utilisateur Discord' }
                  : s
              )
            );
          }

          const youtubeUser = await getYouTubeUserInfo();
          if (youtubeUser && youtubeUser.connected) {
            setServices(prev =>
              prev.map(s =>
                s.key === 'youtube'
                  ? { ...s, connected: true, username: youtubeUser.channel_name || youtubeUser.name || youtubeUser.email || 'Utilisateur YouTube' }
                  : s
              )
            );
          }
        } catch (err) {
          console.error('Error reloading service info:', err);
        }
      })();
    }
  }, [queryParams]);

  const pendingService = services.find(s => s.key === pendingDisconnectKey);

  return (
    <IonPage className="profil-page-container">
      <div className="animated-background"></div>
      <Header showAuthButtons={false} />
      <div className="main-content-wrapper">
        <IonContent fullscreen className="profil-content">
          <div className="profil-page">
            {/* Profile Header Section */}
            <div className="profile-header-section">
              <div className="profile-avatar-large">
                <img
                  src={(() => {
                    const fullname = (user as any)?.fullname || (user as any)?.name || (user as any)?.email || 'User';
                    return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullname)}&background=random&size=200&bold=true&color=fff`;
                  })()}
                  alt="Avatar de l'utilisateur"
                  className="avatar-image-large"
                />
              </div>
              <p className="profile-title">
                {(user as any)?.fullname || (user as any)?.name || (user as any)?.email || 'User'}
              </p>
            </div>

            {/* Alerts */}
            {error && (
              <div className="alert-message error-alert">
                <div className="alert-content">
                  <span className="alert-icon">⚠️</span>
                  <span className="alert-text">{error}</span>
                </div>
              </div>
            )}
            {successMessage && (
              <div className="alert-message success-alert">
                <div className="alert-content">
                  <span className="alert-icon">✓</span>
                  <span className="alert-text">{successMessage}</span>
                </div>
              </div>
            )}

            <ColorModeSelector />

            {/* Services Section */}
            <div className="profile-section">
              <div className="section-header">
                <h2 className="section-title">Linked Services</h2>
                <p className="section-description">Manage your service integrations</p>
              </div>
              {loading ? (
                <div className="loading-container">
                  <div className="loading-spinner"></div>
                  <p className="loading-text">Loading services...</p>
                </div>
              ) : (
                <>
                  <div className="services-grid">
                    {services.map(s => (
                      <ServiceItem
                        key={s.key}
                        logo={s.logo}
                        name={s.name}
                        username={s.username}
                        connected={s.connected}
                        onToggleRequest={() => requestToggle(s)}
                      />
                    ))}
                  </div>

                  {/* Bouton Add Telegram Bot */}
                  <div style={{ marginTop: '40px', textAlign: 'center' }}>
                    <button
                      className="telegram-bot-button text-center"
                      onClick={openTelegramBot}
                      type="button"
                    >
                      Add Telegram Bot
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {pendingService && (
            <div
              className="confirm-overlay"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) cancelDisconnect();
              }}
              aria-modal="true"
              role="dialog"
              aria-labelledby="confirm-title"
            >
              <div className="confirm-modal confirm-bubble">
                <button
                  type="button"
                  className="confirm-close"
                  aria-label="Close"
                  onClick={cancelDisconnect}
                >
                  ×
                </button>
                <h3 id="confirm-title" className="confirm-title">Disconnect</h3>
                <p className="confirm-text">
                  Do you want to disconnect from <b>{pendingService.name}</b>?
                </p>
                <div className="confirm-actions">
                  <button
                    className="confirm-cancel"
                    type="button"
                    onClick={cancelDisconnect}
                  >
                    Cancel
                  </button>
                  <button
                    className="confirm-danger"
                    type="button"
                    onClick={confirmDisconnect}
                    autoFocus
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            </div>
          )}

          <TelegramModals
            telegramStep={telegramStep}
            telegramPhone={telegramPhone}
            telegramCode={telegramCode}
            telegramLoading={telegramLoading}
            onPhoneChange={setTelegramPhone}
            onCodeChange={setTelegramCode}
            onSendCode={handleTelegramSendCode}
            onVerifyCode={handleTelegramVerifyCode}
            onClose={closeTelegramModal}
          />
        </IonContent>
      </div>
      <BottomNavbar active="profile" />
    </IonPage>
  );
};

export default Profil;
