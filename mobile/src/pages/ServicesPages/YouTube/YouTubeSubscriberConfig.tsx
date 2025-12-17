/*
** EPITECH PROJECT, 2025
** AREA
** File description:
** YouTubeSubscriberConfig.tsx
*/

import React, { useState } from 'react';
import { useLocation, useHistory } from 'react-router-dom';
import { IonPage, IonContent, IonToast } from '@ionic/react';
import Header from '../../../components/Header';
import BottomNavbar from '../../../components/BottomNavbar';
import { getWorkflowByName, updateWorkflowActions } from '../../../services/workflowService';
import '../../theme/YouTubeSubscriberConfig.css';

const YouTubeSubscriberConfig: React.FC = () => {
  const location = useLocation();
  const history = useHistory();
  const searchParams = new URLSearchParams(location.search);

  const workflowName = searchParams.get('workflow') || '';
  const serviceName = searchParams.get('service') || '';

  const [channelId, setChannelId] = useState<string>('');
  const [channelGoal, setChannelGoal] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState<'success' | 'danger'>('success');

  const handleSave = async () => {
    // Validation du channel_id (doit commencer par @)
    if (!channelId.trim()) {
      setToastMessage('Veuillez saisir un identifiant de chaîne valide');
      setToastColor('danger');
      setShowToast(true);
      return;
    }

    // Validation du channel_goal (doit être un nombre positif)
    const goalNumber = parseInt(channelGoal.trim(), 10);
    if (!channelGoal.trim() || isNaN(goalNumber) || goalNumber <= 0) {
      setToastMessage('Veuillez saisir un objectif d\'abonnés valide (nombre positif)');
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
        name: 'Check subscriber count goal',
        route: '/youtube/check-subscribers',
        description: `Get the current number of subscribers of a youtuber and compare it to your goal of ${goalNumber.toLocaleString()} subscribers.`,
        parameters: {
          channel_id: channelId.trim(),
          channel_goal: goalNumber
        }
      };

      const response = await updateWorkflowActions(workflowId, actionsData);

      if (!response.success) {
        throw new Error(response.error || 'Erreur lors de la sauvegarde de l\'action');
      }

      localStorage.setItem('actionName', 'Check subscriber count goal');
      setToastMessage('Action YouTube configurée avec succès!');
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
          <div className="youtube-config-page">
            <div className="youtube-config-card">
              {/* Header avec icône YouTube */}
              <div className="youtube-config-header">
                <h2 className="youtube-config-title">
                  Youtube Configuration
                </h2>
              </div>

              {/* Body du card */}
              <div className="youtube-config-body">
                {/* Section d'information */}
                <div className="youtube-info-section">
                  <div className="youtube-info-item">
                    <span className="youtube-info-label">Workflow:</span>
                    <span className="youtube-info-value">{decodeURIComponent(workflowName)}</span>
                  </div>
                  <div className="youtube-info-item">
                    <span className="youtube-info-label">Action:</span>
                    <span className="youtube-info-value">Check subscriber count goal</span>
                  </div>
                </div>

                {/* Formulaire de configuration */}
                <div className="youtube-form">
                  <div className="youtube-form-group">
                    <label className="youtube-form-label">Channel ID *</label>
                    <input
                      className="youtube-form-input"
                      type="text"
                      value={channelId}
                      onChange={(e) => setChannelId(e.target.value)}
                      required
                    />
                    <p className="youtube-helper-text">
                      Find ID here : <a href="https://commentpicker.com/youtube-channel-id.php" target="_blank" rel="noopener noreferrer">https://commentpicker.com/youtube-channel-id.php</a>
                    </p>
                  </div>

                  <div className="youtube-form-group">
                    <label className="youtube-form-label">Subscriber Goal *</label>
                    <input
                      className="youtube-form-input"
                      type="number"
                      value={channelGoal}
                      placeholder="Ex: 10000"
                      onChange={(e) => setChannelGoal(e.target.value)}
                      min="1"
                      required
                    />
                    <p className="youtube-helper-text">
                      Set your target number of subscribers
                    </p>
                  </div>

                  {/* Boutons d'action */}
                  <div className="youtube-actions">
                    <button
                      className={`youtube-btn youtube-btn-primary ${saving ? 'youtube-btn-loading' : ''}`}
                      onClick={handleSave}
                      disabled={saving || !channelId.trim() || !channelGoal.trim()}
                    >
                      {saving ? (
                        <>
                          <span className="youtube-btn-spinner"></span>
                          Saving...
                        </>
                      ) : (
                        <>
                          Save
                        </>
                      )}
                    </button>

                    <button
                      className="youtube-btn youtube-btn-secondary"
                      onClick={handleCancel}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                  </div>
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

export default YouTubeSubscriberConfig;
