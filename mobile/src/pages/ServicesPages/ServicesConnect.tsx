/*
** EPITECH PROJECT, 2025
** AREA
** File description:
** ServicesConnect.tsx
*/

import React, { useState, useEffect } from 'react';
import {
  IonPage,
  IonContent,
  IonButton,
  IonText,
  IonSpinner,
  useIonRouter
} from '@ionic/react';
import { useLocation } from 'react-router-dom';
import { useHistory } from 'react-router-dom';
import Header from '../../components/Header';
import BottomNavbar from '../../components/BottomNavbar';
import { getApiUrl, fetchServices, sendTelegramCode, verifyTelegramCode, getTelegramUserInfo } from '../../servicesAPI';
import TelegramModals from '../../components/TelegramModals';
import '../theme/ServicesConnect.css';

// Interface pour les services
interface ServiceInfo {
  id: number;
  name: string;
  description: string;
  logo: string;
  serviceKey: string;
  connectUrl?: string;
}

const ServicesConnect: React.FC = () => {
  const history = useHistory();
  const location = useLocation();

  const params = new URLSearchParams(location.search);
  const serviceId = parseInt(params.get('service') || '0');
  const mode = params.get('mode');
  const workflowName = params.get("workflow") || '';

  const [services, setServices] = useState<ServiceInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingService, setLoadingService] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // États pour le flux Telegram
  const [telegramPhone, setTelegramPhone] = useState('');
  const [telegramCode, setTelegramCode] = useState('');
  const [telegramStep, setTelegramStep] = useState<'phone' | 'code' | null>(null);
  const [telegramLoading, setTelegramLoading] = useState(false);

  useEffect(() => {
    const loadServices = async () => {
      try {
        setLoadingService(true);
        const servicesData = await fetchServices();
        // Transformer les données de la BDD
        const formattedServices: ServiceInfo[] = servicesData.map((service: any) => {
          const serviceKey = service.name.toLowerCase();
          let connectUrl = undefined;
          // Définir les URLs de connexion selon le service
          if (serviceKey === 'spotify') {
            connectUrl = '/spotify/login';
          } else if (serviceKey === 'discord') {
            connectUrl = '/discord/login';
          } else if (serviceKey === 'google' || serviceKey === 'gmail') {
            connectUrl = '/auth/google';
          } else if (serviceKey === 'notion') {
            connectUrl = '/notion/login';
          } else if (serviceKey === 'youtube') {
            connectUrl = '/youtube/login';
          } else if (serviceKey === 'telegram') {
            connectUrl = '/telegram/send-code'; // Telegram utilise un flux différent
          }
          return {
            id: service.id,
            name: service.name,
            description: service.description || '',
            logo: service.icon_url || '/Logo-AREA.png',
            serviceKey,
            connectUrl
          };
        });

        setServices(formattedServices);
      } catch (error) {
        console.error('Error loading services:', error);
        setError('Erreur lors du chargement des services');
      } finally {
        setLoadingService(false);
      }
    };

    loadServices();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('spotify_success') === '1' || params.get('discord_success') === '1' || params.get('youtube_success') === '1' || params.get('telegram_success') === '1') {
      history.push(`/choose-action-reaction?mode=${mode}&service=${serviceId}&workflow=${encodeURIComponent(workflowName)}`);
    }
  }, [location.search, history, mode, serviceId, workflowName]);

  const serviceInfo = services.find(s => s.id === serviceId);

  useEffect(() => {
    const checkTelegramConnection = async () => {
      const currentService = services.find(s => s.id === serviceId);
      if (!currentService || currentService.serviceKey !== 'telegram') return;

      try {
        const telegramUser = await getTelegramUserInfo();
        if (telegramUser && telegramUser.id) {
          console.log('Telegram already connected, redirecting...');
          history.push(`/choose-action-reaction?mode=${mode}&service=${serviceId}&workflow=${encodeURIComponent(workflowName)}`);
        }
      } catch (err) {
        console.log('Telegram not connected');
      }
    };

    if (services.length > 0) {
      checkTelegramConnection();
    }
  }, [services, serviceId, history, mode, workflowName]);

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
      await verifyTelegramCode(telegramPhone, telegramCode);

      setTelegramStep(null);
      history.push(`/choose-action-reaction?mode=${mode}&service=${serviceId}&workflow=${encodeURIComponent(workflowName)}&telegram_success=1`);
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

  const handleConnect = async () => {
    if (!serviceInfo || !mode || !workflowName.trim()) {
      setError('Paramètres manquants dans l\'URL');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const apiUrl = getApiUrl();
      switch (serviceInfo.serviceKey) {
        case 'weather':
          history.push(`/choose-action-reaction?mode=${mode}&service=${serviceId}&workflow=${encodeURIComponent(workflowName)}`);
          break;

        case 'spotify':
          const currentPath = location.pathname + location.search;
          const spotifyUrl = `${apiUrl}/spotify/login?mode=${mode}&service=${serviceId}&workflow=${encodeURIComponent(workflowName)}&redirect=${encodeURIComponent(currentPath)}`;
          window.location.href = spotifyUrl;
          break;

        case 'discord':
          const currentPathDiscord = location.pathname + location.search;
          const discordUrl = `${apiUrl}/discord/login?mode=${mode}&service=${serviceId}&workflow=${encodeURIComponent(workflowName)}&redirect=${encodeURIComponent(currentPathDiscord)}`;
          window.location.href = discordUrl;
          break;

        case 'youtube':
          const currentPathYoutube = location.pathname + location.search;
          const youtubeUrl = `${apiUrl}/youtube/login?mode=${mode}&service=${serviceId}&workflow=${encodeURIComponent(workflowName)}&redirect=${encodeURIComponent(currentPathYoutube)}`;
          window.location.href = youtubeUrl;
          break;

        case 'telegram':
          try {
            const telegramUser = await getTelegramUserInfo();
            if (telegramUser && telegramUser.id) {
              history.push(`/choose-action-reaction?mode=${mode}&service=${serviceId}&workflow=${encodeURIComponent(workflowName)}`);
              setLoading(false);
              return;
            }
          } catch (err) {
            console.log('Telegram not connected, showing modal');
          }
          setTelegramStep('phone');
          setTelegramPhone('');
          setTelegramCode('');
          setLoading(false);
          break;

        case 'google':
        case 'notion':
          if (serviceInfo.connectUrl) {
            window.location.href = `${apiUrl}${serviceInfo.connectUrl}`;
          } else {
            setError(`Connexion ${serviceInfo.name} non implémentée`);
          }
          break;

        default:
          setError(`Service ${serviceInfo.name} non supporté`);
      }
    } catch (err) {
      console.error('Erreur lors de la connexion:', err);
      setError('Erreur lors de la connexion au service');
    } finally {
      setLoading(false);
    }
  };

  if (loadingService) {
    return (
      <IonPage>
        <Header showAuthButtons={false} />
        <IonContent fullscreen>
          <div className="animated-background" aria-hidden="true"></div>
          <div className="main-content-wrapper">
            <div className="connect-service-page">
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <IonSpinner name="crescent" />
                <p>Chargement du service...</p>
              </div>
            </div>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  if (!serviceInfo) {
    return (
      <IonPage>
        <Header showAuthButtons={false} />
        <IonContent fullscreen>
          <div className="animated-background" aria-hidden="true"></div>
          <div className="main-content-wrapper">
            <div className="connect-service-page">
              <h2>Service non trouvé</h2>
              <p>Le service avec l'ID {serviceId} n'existe pas.</p>
              <IonButton
                onClick={() => history.goBack()}
                className="btn-back"
              >
                Retour
              </IonButton>
              <BottomNavbar active="new" />
            </div>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <Header showAuthButtons={false} />
      <IonContent fullscreen>
        <div className="animated-background" aria-hidden="true"></div>
        <div className="main-content-wrapper">
          <div className="connect-service-page">
            <div className="service-info">
              <img
                src={serviceInfo.logo}
                alt={serviceInfo.name}
                className="service-logo-large"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                }}
              />
              <h2>Connect to {serviceInfo.name}</h2>
              <p className="service-description">{serviceInfo.description}</p>
            </div>

            {error && (
              <div className="error-message">
                <IonText color="danger">{error}</IonText>
              </div>
            )}

            <div className="connect-actions">
              <IonButton 
                onClick={handleConnect} 
                className="btn-connect"
                disabled={loading}
                expand="block"
              >
                {loading ? (
                  <>
                    <IonSpinner name="crescent" />
                    <span style={{ marginLeft: '8px' }}>Connexion...</span>
                  </>
                ) : (
                  `Connect to ${serviceInfo.name}`
                )}
              </IonButton>

              <IonButton
                onClick={() => history.goBack()}
                className="btn-back"
                fill="outline"
                expand="block"
              >
                Retour
              </IonButton>
            </div>

            <BottomNavbar active="new" />
          </div>
        </div>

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
    </IonPage>
  );
};

export default ServicesConnect;
