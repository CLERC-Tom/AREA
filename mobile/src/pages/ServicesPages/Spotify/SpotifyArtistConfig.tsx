import React, { useState } from 'react';
import { useLocation, useHistory } from 'react-router-dom';
import { IonPage, IonContent, IonItem, IonLabel, IonInput, IonButton, IonToast } from '@ionic/react';
import Header from '../../../components/Header';
import BottomNavbar from '../../../components/BottomNavbar';
import { getWorkflowByName, updateWorkflowActions } from '../../../services/workflowService';
import '../../theme/SpotifyArtistConfig.css';

const SpotifyArtistConfig: React.FC = () => {
  const location = useLocation();
  const history = useHistory();
  const searchParams = new URLSearchParams(location.search);

  const workflowName = searchParams.get('workflow') || '';
  const serviceName = searchParams.get('service') || '';

  const [artistName, setArtistName] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState<'success' | 'danger'>('success');

  const handleSave = async () => {
    if (!artistName.trim()) {
      setToastMessage('Veuillez saisir un nom d\'artiste valide');
      setToastColor('danger');
      setShowToast(true);
      return;
    }

    setSaving(true);

    try {
      const workflowResponse = await getWorkflowByName(decodeURIComponent(workflowName));

      if (!workflowResponse.success || !workflowResponse.workflow) {
        throw new Error('Workflow introuvable');
      }

      const workflowId = workflowResponse.workflow.id;

      const actionsData = {
        name: 'Is listening an Artist',
        route: '/spotify/current-artist',
        description: `Checks if you are currently listening to ${artistName.trim()}`,
        parameters: {
          artist_name: artistName.trim()
        }
      };

      const response = await updateWorkflowActions(workflowId, actionsData);

      if (!response.success) {
        throw new Error(response.error || 'Erreur lors de la sauvegarde de l\'action');
      }

      localStorage.setItem('actionName', 'Is listening an Artist');
      setToastMessage('Action Spotify configurée avec succès!');
      setToastColor('success');
      setShowToast(true);

      setTimeout(() => {
        const encoded = encodeURIComponent(workflowName);
        history.push(`/home/${encoded}`);
      }, 1500);

    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      setToastMessage(error instanceof Error ? error.message : 'Erreur lors de la sauvegarde');
      setToastColor('danger');
      setShowToast(true);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    history.goBack();
  };

  return (
    <IonPage>
      <Header showAuthButtons={false} />
      <IonContent fullscreen>
        <div className="animated-background"></div>
        <div className="main-content-wrapper">
          <div className="main-content">
            <div className="spotify-config-container">
              <h2 className="choose-title">Configuration Spotify Artist</h2>

              <div className="config-info-card">
                <div className="info-icon">🎵</div>
                <div className="info-content">
                  <h3>Configure your favorite artist</h3>
                  <p className="example-text">
                    <strong>Examples:</strong> Drake, Jul, The Weeknd, etc.
                  </p>
                </div>
              </div>

              <div className="form-container">
                <IonItem className="form-item">
                  <IonLabel position="stacked">Artist Name</IonLabel>
                  <IonInput
                    className="workflow-input"
                    value={artistName}
                    placeholder="Ex: Drake"
                    onIonInput={(e) => setArtistName(e.detail.value!)}
                    type="text"
                    required
                  />
                </IonItem>

                <div className="button-group">
                  <IonButton
                    className="btn-primary"
                    expand="block"
                    onClick={handleSave}
                    disabled={saving || !artistName.trim()}
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </IonButton>

                  <IonButton
                    className="btn-secondary"
                    expand="block"
                    fill="outline"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    Cancel
                  </IonButton>
                </div>
              </div>
            </div>

            <BottomNavbar active="new" />
          </div>
        </div>

        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={toastMessage}
          duration={3000}
          color={toastColor}
          position="bottom"
        />
      </IonContent>
    </IonPage>
  );
};

export default SpotifyArtistConfig;
