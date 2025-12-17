import React, { useState, useEffect } from 'react';
import PasswordToggle from '../../components/PasswordToggle';
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonLoading, IonToast } from '@ionic/react';
import '../theme/Login.css';
import '../theme/LandingPage.css';
import Header from '../../components/Header';
import { useHistory } from 'react-router-dom';
import { handleLoginService, handleGithubAuthService } from '../../services/authService';
import { useAuth } from '../../contexts/AuthContext';

const Login: React.FC = () => {
  const history = useHistory();
  const { login, isAuthenticated } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState<'success' | 'danger'>('danger');

  useEffect(() => {
    if (isAuthenticated) {
      history.push('/home');
    }

    const urlParams = new URLSearchParams(window.location.search);
    const githubSuccess = urlParams.get('github_success');
    const githubError = urlParams.get('error');
    if (!githubSuccess && githubError === 'github_auth_failed') {
      setToastMessage('Error connecting with GitHub. Please try again.');
      setToastColor('danger');
      setShowToast(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    } else {
    }
  }, [isAuthenticated, history]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      setToastMessage('Veuillez remplir tous les champs.');
      setToastColor('danger');
      setShowToast(true);
      return;
    }

    setIsLoading(true);

    try {
      const response = await handleLoginService(email, password);
      login({
        id: response.user.id,
        email: response.user.email
      });

      setToastMessage('Connection successful!');
      setToastColor('success');
      setShowToast(true);
      setTimeout(() => {
        history.push('/home');
      }, 1000);
    } catch (error: any) {
      setToastMessage(error.message || 'Email ou mot de passe incorrect.');
      setToastColor('danger');
      setShowToast(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGithub = () => {
    handleGithubAuthService();
  };

  return (
    <IonPage>
      <Header showAuthButtons={false} />

      <IonContent className="login-content" fullscreen>
        <div className="animated-background"></div>

        <div className="main-content-wrapper">
          <div className="main-content">
            <div className="login-container">
              <h1 className="login-title">Log In</h1>

              <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email" className="form-label">Email</label>
              <input
                id="email"
                className="form-input"
                type="email"
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group password-group">
              <label htmlFor="password" className="form-label">Password</label>
              <div className="password-wrapper">
                <input
                  id="password"
                  className="form-input"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="•••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <PasswordToggle show={showPassword} onToggle={() => setShowPassword((s) => !s)} />
              </div>
            </div>

            <IonButton type="submit" expand="block" className="btn-primary" disabled={isLoading}>
              {isLoading ? 'Connecting...' : 'Log In'}
            </IonButton>
          </form>

          <div className="signup-section">
            <span className="signup-text">Don't have an account ? </span>
            <a href="/signup" className="signup-link" onClick={() => history.push('/signup')}>Sign Up</a>
          </div>

          <div className="avatar-container">
            <span className="divider-line" />
            <div className="avatar">
              <img src="/Logo-AREA.png" alt="Avatar" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
            </div>
            <span className="divider-line" />
          </div>

          <IonButton type="button" expand="block" className="github-btn" onClick={handleGithub}>
            <svg className="github-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
            Log in with Github
          </IonButton>
            </div>
          </div>
        </div>
        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={toastMessage}
          duration={3000}
          color={toastColor}
          position="top"
        />
      </IonContent>
    </IonPage>
  );
};

export default Login;
