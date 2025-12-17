import { Redirect, Route } from 'react-router-dom';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { IonReactRouter } from '@ionic/react-router';

import CreateWorkflow from './pages/ServicesPages/CreateWorkflow';
import Services from './pages/ServicesPages/Services';
import ServicesConnect from './pages/ServicesPages/ServicesConnect';
import ChooseTriggerOrReaction from './pages/ServicesPages/ChooseTriggerOrReaction';
import DiscordChannelConfig from './pages/ServicesPages/Discord/DiscordChannelConfig';
import SpotifyArtistConfig from './pages/ServicesPages/Spotify/SpotifyArtistConfig';
import SpotifyAlbumConfig from './pages/ServicesPages/Spotify/SpotifyAlbumConfig';
import YouTubeSubscriberConfig from './pages/ServicesPages/YouTube/YouTubeSubscriberConfig';
import TelegramReactionConfig from './pages/ServicesPages/Telegram/TelegramReactionConfig';
import Home from './pages/Home/Home';
import WorkflowDetail from './pages/Home/WorkflowDetail';
import Login from './pages/WelocomePages/Login';
import LandingPage from './pages/WelocomePages/LandingPage';
import Signup from './pages/WelocomePages/Signup';
import Profil from './pages/Profil/Profil';
import { AuthProvider } from './contexts/AuthContext';
import { ColorModeProvider } from './contexts/ColorModeContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import '@ionic/react/css/palettes/dark.system.css';

import './pages/theme/ColorMode.css';
import './pages/theme/Theme.css'; // Ajouter cet import

setupIonicReact();

const AppInner: React.FC = () => {
  useEffect(() => {
    const configureStatusBar = async () => {
      try {
        if (Capacitor.isNativePlatform()) {
          await StatusBar.setOverlaysWebView({ overlay: false });
          await StatusBar.setStyle({ style: Style.Dark });
          await StatusBar.show();
        }
      } catch (e) {
      }
    };

    configureStatusBar();
  }, []);

  return (
    <IonReactRouter>
      <ThemeProvider>
      <ColorModeProvider>
        <AuthProvider>
          <IonRouterOutlet animated={false}>
          {/* Routes publiques */}
          <Route exact path="/landing" component={LandingPage} />
          <Route exact path="/login" component={Login} />
          <Route exact path="/signup" component={Signup} />

          {/* Routes protégées */}
          <ProtectedRoute exact path="/home/:workflowName" component={WorkflowDetail} />
          <ProtectedRoute exact path="/home" component={Home} />
          {/* <ProtectedRoute exact path="/home/workflow/:workflowId" component={WorkflowDetail} /> */}
          <ProtectedRoute exact path="/profile" component={Profil} />
          <ProtectedRoute exact path="/createworkflow" component={CreateWorkflow} />
          <ProtectedRoute exact path="/services" component={Services} />
          <ProtectedRoute exact path="/connect" component={ServicesConnect} />
          <ProtectedRoute exact path="/choose-action-reaction" component={ChooseTriggerOrReaction} />
          <ProtectedRoute exact path="/discord-channel-config" component={DiscordChannelConfig} />
          <ProtectedRoute exact path="/spotify-artist-config" component={SpotifyArtistConfig} />
          <ProtectedRoute exact path="/spotify-album-config" component={SpotifyAlbumConfig} />
          <ProtectedRoute exact path="/youtube-subscriber-config" component={YouTubeSubscriberConfig} />
          <ProtectedRoute exact path="/telegram-reaction-config" component={TelegramReactionConfig} />

          {/* Route par défaut */}
          <Route exact path="/">
            <Redirect to="/landing" />
          </Route>
        </IonRouterOutlet>
        </AuthProvider>
      </ColorModeProvider>
    </ThemeProvider>
    </IonReactRouter>
  );
};

const App: React.FC = () => (
  <IonApp>
    <AppInner />
  </IonApp>
);

export default App;
