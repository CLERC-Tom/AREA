// LandingPage.tsx
import React, { useEffect } from 'react';
import { IonContent, IonPage, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonGrid, IonRow, IonCol } from '@ionic/react';
import { useHistory } from 'react-router-dom';
import { cloudDownloadOutline, globeOutline } from 'ionicons/icons';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';
import '../theme/LandingPage.css';
import Header from '../../components/Header';

const LandingPage: React.FC = () => {
  const history = useHistory();

  useEffect(() => {
    const setupStatusBar = async () => {
      if (Capacitor.isNativePlatform()) {
        try {
          await StatusBar.setStyle({ style: Style.Light });
          await StatusBar.setBackgroundColor({ color: '#000000ff' });
          await StatusBar.setOverlaysWebView({ overlay: false });
        } catch (error) {
          console.log('StatusBar setup error:', error);
        }
      }
    };

    setupStatusBar();
  }, []);

  const handleLogin = () => {
    history.push('/login');
  };

  const handleSignUp = () => {
    history.push('/signup');
  };

  const handleAccessOnline = () => {
    history.push('/login');
  };

  const handleDownloadAPK = () => {
    const apkUrl = 'http://localhost:8080/client.apk';
    window.open(apkUrl, '_blank');
    history.push("/landing");
  };

  return (
    <IonPage>
      <Header />

      <IonContent className="landing-content" fullscreen>
        <div className="animated-background"></div>

        <div className="main-content-wrapper">
          <div className="main-content">
            <IonGrid className="content-grid">
              <IonRow className="content-row">
                <IonCol size="12" sizeMd="6" className="image-section">
                  <div className="image-container">
                    <img
                      src="/Logo-AREA.png"
                      alt="AREA Monkey"
                      className="feature-image"
                    />
                  </div>
                </IonCol>
                <IonCol size="12" sizeMd="6" className="text-section">
                  <div className="text-content">
                    <h1 className="welcome-text">
                      Welcome to AREA — Connect, Automate, React
                    </h1>
                    <p className="subtitle">
                      Your all-in-one platform to integrate services and automate workflows with ease.
                    </p>

                    <div className="action-buttons">
                      <IonButton
                        expand="block"
                        className="btn-primary"
                        onClick={handleAccessOnline}
                      >
                        <IonIcon icon={globeOutline} slot="start" />
                        {Capacitor.isNativePlatform() ? 'Continue to app' : 'Access online'}
                      </IonButton>

                      {!Capacitor.isNativePlatform() && (
                        <IonButton
                          expand="block"
                          fill="outline"
                          className="btn-secondary"
                          onClick={handleDownloadAPK}
                        >
                          <IonIcon icon={cloudDownloadOutline} slot="start" />
                          Download APK
                        </IonButton>
                      )}
                    </div>
                  </div>
                </IonCol>
              </IonRow>
            </IonGrid>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default LandingPage;