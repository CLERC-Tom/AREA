import React, { useState } from 'react';
import { useLocation, useHistory } from 'react-router-dom';
import { IonPage, IonContent, IonItem, IonLabel, IonInput, IonButton, IonToast } from '@ionic/react';
import Header from '../../../components/Header';
import BottomNavbar from '../../../components/BottomNavbar';
import { getWorkflowByName, updateWorkflowReactions } from '../../../services/workflowService';
import '../../theme/DiscordChannelConfig.css';

const DiscordChannelConfig: React.FC = () => {
  const location = useLocation();
  const history = useHistory();
  const searchParams = new URLSearchParams(location.search);

  const workflowName = searchParams.get('workflow') || '';
  const serviceName = searchParams.get('service') || '';

  const [channelId, setChannelId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState<'success' | 'danger'>('success');

  const handleSave = async () => {
    if (!channelId.trim()) {
      setToastMessage('Veuillez saisir un ID de channel valide');
      setToastColor('danger');
      setShowToast(true);
      return;
    }

    if (!/^\d+$/.test(channelId.trim())) {
      setToastMessage('L\'ID du channel doit être un nombre');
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

      const reactionsData = {
        name: 'Send discord Channel message',
        route: '/discord/send-channel-message',
        description: 'Send a channel message in a discord server.',
        parameters: {
          channel_id: channelId.trim()
        }
      };

      const response = await updateWorkflowReactions(workflowId, reactionsData);

      if (!response.success) {
        throw new Error(response.error || 'Erreur lors de la sauvegarde de la réaction');
      }

      localStorage.setItem('reactionName', 'Send discord Channel message');
      setToastMessage('Réaction Discord configurée avec succès!');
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
            <div className="discord-config-container">
              <h2 className="choose-title">Configuration Discord Channel</h2>

              <div className="config-info-card">
                <div className="info-icon">💡</div>
                <div className="info-content">
                  <h3>How to find a Discord channel ID:</h3>
                  <ol>
                    <li>Open Discord and go to your server</li>
                    <li>Right-click on the desired channel</li>
                    <li>Select "Copy ID"</li>
                    <li>Paste the ID below</li>
                  </ol>
                </div>
              </div>

              <div className="form-container">
                <IonItem className="form-item">
                  <IonLabel position="stacked">Discord Channel ID</IonLabel>
                  <IonInput
                    className="workflow-input"
                    value={channelId}
                    placeholder="Ex: 1422936251744649227"
                    onIonInput={(e) => setChannelId(e.detail.value!)}
                    type="text"
                    required
                  />
                </IonItem>

                <div className="button-group">
                  <IonButton
                    className="btn-primary"
                    expand="block"
                    onClick={handleSave}
                    disabled={saving || !channelId.trim()}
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

export default DiscordChannelConfig;