import React, { useState, useEffect } from 'react';
import { useLocation, useHistory } from 'react-router-dom';
import { IonPage, IonContent, IonToast } from '@ionic/react';
import Header from '../../../components/Header';
import BottomNavbar from '../../../components/BottomNavbar';
import TelegramChatSelector from '../../../components/TelegramChatSelector';
import { getWorkflowByName, updateWorkflowReactions } from '../../../services/workflowService';
import '../../theme/TelegramReactionConfig.css';

type ReactionType = 'send-message' | 'send-message-bot' | 'send-group-message' | 'send-group-message-bot';

const TelegramReactionConfig: React.FC = () => {
  const location = useLocation();
  const history = useHistory();
  const searchParams = new URLSearchParams(location.search);

  const workflowName = searchParams.get('workflow') || '';
  const reactionRoute = searchParams.get('route') || '';
  const reactionName = searchParams.get('name') || '';

  const [selectedChatId, setSelectedChatId] = useState<string>('');
  const [selectedChatName, setSelectedChatName] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState<'success' | 'danger'>('success');

  const getReactionType = (): ReactionType => {
    switch (reactionRoute) {
      case '/telegram/send-message':
        return 'send-message';
      case '/telegram/send-message-bot':
        return 'send-message-bot';
      case '/telegram/send-group-message':
        return 'send-group-message';
      case '/telegram/send-group-message-bot':
        return 'send-group-message-bot';
      default:
        return 'send-message';
    }
  };

  const reactionType = getReactionType();

  const handleChatSelect = (chatId: string, chatName: string) => {
    setSelectedChatId(chatId);
    setSelectedChatName(chatName);
    console.log('Chat sélectionné:', { chatId, chatName });
  };

  const handleSave = async () => {
    if (!selectedChatId) {
      setToastMessage('Please select a chat');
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
        name: reactionName,
        route: reactionRoute,
        description: `${reactionName} - ${selectedChatName}`,
        config: {
          chat_id: selectedChatId,
          chat_name: selectedChatName
        }
      };

      console.log('Saving Telegram reaction:', reactionsData);

      const response = await updateWorkflowReactions(workflowId, reactionsData);

      if (!response.success) {
        throw new Error(response.error || 'Erreur lors de la sauvegarde de la réaction');
      }

      localStorage.setItem('reactionName', reactionName);

      setToastMessage('Réaction Telegram configurée avec succès!');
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
      setSaving(false);
    }
  };

  const getReactionLabel = () => {
    switch (reactionRoute) {
      case '/telegram/send-message':
        return 'Message privé (Telethon)';
      case '/telegram/send-message-bot':
        return 'Message privé (Bot)';
      case '/telegram/send-group-message':
        return 'Message groupe (Telethon)';
      case '/telegram/send-group-message-bot':
        return 'Message groupe (Bot)';
      default:
        return 'Message Telegram';
    }
  };

  return (
    <IonPage>
      <Header showAuthButtons={false} />
      <IonContent fullscreen>
        <div className="animated-background"></div>
        <div className="main-content-wrapper">
          <div className="telegram-config-page">
            <div className="telegram-config-card">
              {/* Header avec icône Telegram */}
              <div className="telegram-config-header">
                <h2 className="telegram-config-title">
                  Telegram Configuration
                </h2>
              </div>
              {/* Body du card */}
              <div className="telegram-config-body">
                {/* Section d'information */}
                <div className="telegram-info-section">
                  <div className="telegram-info-item">
                    <span className="telegram-info-label">Workflow:</span>
                    <span className="telegram-info-value">{decodeURIComponent(workflowName)}</span>
                  </div>
                  <div className="telegram-info-item">
                    <span className="telegram-info-label">Réaction:</span>
                    <span className="telegram-info-value">{reactionName}</span>
                  </div>
                  <div className="telegram-info-item">
                    <span className="telegram-info-label">Type:</span>
                    <span className="telegram-info-value">{getReactionLabel()}</span>
                  </div>
                </div>

                {/* Formulaire de sélection */}
                <div className="telegram-form">
                  <div className="telegram-form-group">
                    <label className="telegram-form-label">Select Chat</label>
                    <TelegramChatSelector
                      reactionType={reactionType}
                      value={selectedChatId}
                      onChatSelect={handleChatSelect}
                      placeholder="Choose a chat..."
                    />
                  </div>

                  {/* Affichage du chat sélectionné */}
                  {selectedChatName && (
                    <div className="telegram-selected-chat">
                      <p className="telegram-selected-text">
                        Selected Chat: <span className="telegram-selected-name">{selectedChatName}</span>
                      </p>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="telegram-actions">
                    <button
                      className={`telegram-btn telegram-btn-primary ${saving ? 'telegram-btn-loading' : ''}`}
                      onClick={handleSave}
                      disabled={!selectedChatId || saving}
                    >
                      {saving ? (
                        <>
                          <span className="telegram-btn-spinner"></span>
                          Saving...
                        </>
                      ) : (
                        <>
                          Save
                        </>
                      )}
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

export default TelegramReactionConfig;
