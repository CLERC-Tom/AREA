import React, { useEffect, useState } from 'react';
import {
  IonPage,
  IonContent,
  IonSpinner,
  IonButton,
  IonIcon,
  IonCard,
  IonCardContent,
  IonChip,
  IonLabel,
  IonToast
} from '@ionic/react';
import { useParams, useHistory } from 'react-router-dom';
import { arrowBack, add, flashOutline, settingsOutline, mailOutline, musicalNotesOutline, logoGithub, logoDiscord, logoTwitter, logoInstagram, logoYoutube, globeOutline, trashOutline } from 'ionicons/icons';
import Header from '../../components/Header';
import BottomNavbar from '../../components/BottomNavbar';
import { getWorkflowByName, Workflow, deleteReaction } from '../../services/workflowService';
import { fetchServices } from '../../servicesAPI';
import '../theme/WorkflowDetail.css';
import '../theme/variable.css';
import { useIonViewWillEnter } from '@ionic/react';

interface WorkflowDetailParams {
  workflowName: string;
}

const WorkflowDetail: React.FC = () => {
  const { workflowName } = useParams<WorkflowDetailParams>();
  const history = useHistory();
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showToast, setShowToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [toastColor, setToastColor] = useState<string>('danger');


  useEffect(() => {
    if (workflowName) {
      loadWorkflowDetails();
    }
  }, [workflowName]);

  // Recharger les détails du workflow quand la page devient visible
  useIonViewWillEnter(() => {
    if (workflowName) {
      loadWorkflowDetails();
    }
  });

  const loadWorkflowDetails = async () => {
    setIsLoading(true);

    try {
      const decodedWorkflowName = decodeURIComponent(workflowName);
      console.log('Loading workflow details for:', decodedWorkflowName);
      const response = await getWorkflowByName(decodedWorkflowName);
      console.log('Workflow response:', response);

      if (response.success && response.workflow) {
        console.log('Workflow data:', response.workflow);
        console.log('Actions data:', response.workflow.actions);
        console.log('Reactions data:', response.workflow.reactions);
        setWorkflow(response.workflow);
      } else {
        console.log('Failed to load workflow:', response.error);
      }
    } catch (error) {
      console.error('Erreur lors du chargement du workflow:', error);
      setToastMessage('Erreur lors du chargement du workflow');
      setToastColor('danger');
      setShowToast(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    history.goBack();
  };

  const handleAddAction = () => {
    if (!workflowName) return;
    const encodedWorkflow = encodeURIComponent(workflowName);
    history.push(`/services?mode=then&workflow=${encodedWorkflow}`);
  };

  const handleDeleteReaction = async (reactionIndex: number) => {
    if (!workflow) return;

    try {
      const response = await deleteReaction(workflow.id, reactionIndex);
      
      if (response.success) {
        setToastMessage('Réaction supprimée avec succès');
        setToastColor('success');
        setShowToast(true);
        
        // Recharger les détails du workflow
        await loadWorkflowDetails();
      } else {
        setToastMessage(response.error || 'Erreur lors de la suppression de la réaction');
        setToastColor('danger');
        setShowToast(true);
      }
    } catch (error) {
      console.error('Erreur lors de la suppression de la réaction:', error);
      setToastMessage('Erreur lors de la suppression de la réaction');
      setToastColor('danger');
      setShowToast(true);
    }
  };


  const getServiceIcon = (serviceName: string) => {
    switch (serviceName.toLowerCase()) {
      case 'gmail':
      case 'google':
      case 'email':
        return <IonIcon icon={mailOutline} className="service-icon" />;
      case 'spotify':
      case 'music':
        return <IonIcon icon={musicalNotesOutline} className="service-icon" />;
      case 'github':
        return <IonIcon icon={logoGithub} className="service-icon" />;
      case 'discord':
        return <IonIcon icon={logoDiscord} className="service-icon" />;
      case 'twitter':
      case 'x':
        return <IonIcon icon={logoTwitter} className="service-icon" />;
      case 'instagram':
        return <IonIcon icon={logoInstagram} className="service-icon" />;
      case 'youtube':
        return <IonIcon icon={logoYoutube} className="service-icon" />;
      case 'webhook':
      case 'http':
      case 'api':
        return <IonIcon icon={globeOutline} className="service-icon" />;
      default:
        return <IonIcon icon={settingsOutline} className="service-icon" />;
    }
  };

  const renderTrigger = () => {
    const actions = workflow?.actions;

    if (!actions || !Array.isArray(actions) || actions.length === 0) {
      return (
        <div className="chain-item">
          <div className="chain-badge">IF</div>
          <IonCard className="chain-card empty-card">
            <IonCardContent>
              <p>No action configured</p>
              <div style={{ marginTop: 18 }}>
                <IonButton
                  fill="solid"
                  className="add-action-button"
                  onClick={() => {
                    if (!workflowName) return;
                    const encodedWorkflow = encodeURIComponent(workflowName);
                    history.push(`/services?mode=if&workflow=${encodedWorkflow}`);
                  }}
                >
                  <IonIcon icon={add} slot="start" />
                  Add an action
                </IonButton>
              </div>
            </IonCardContent>
          </IonCard>
        </div>
      );
    }

    const action = actions[0];

    return (
      <div className="chain-item">
        <div className="chain-badge">IF</div>
        <IonCard className="chain-card">
          <IonCardContent>
            <div className="service-content">
              <div className="service-details">
                <h3 className="service-name">{action.name}</h3>
                <p className="service-description">{action.description}</p>
                {/* Afficher le nom de l'artiste si disponible pour l'action Spotify "Is listening an Artist" */}
                {action.route === '/spotify/current-artist' && action.parameters && action.parameters.artist_name && (
                  <p className="service-meta-extra">Artist: <strong>{action.parameters.artist_name}</strong></p>
                )}
                {/* Afficher le nom de l'album si disponible pour l'action Spotify "Is listening an Album" */}
                {action.route === '/spotify/current-album' && action.parameters && action.parameters.album_name && (
                  <p className="service-meta-extra">Album: <strong>{action.parameters.album_name}</strong></p>
                )}
                {/* Afficher les paramètres YouTube pour l'action "Check subscriber count goal" */}
                {action.route === '/youtube/check-subscribers' && action.parameters && (
                  <>
                    {action.parameters.channel_id && (
                      <p className="service-meta-extra">Channel: <strong>{action.parameters.channel_id}</strong></p>
                    )}
                    {action.parameters.channel_goal && (
                      <p className="service-meta-extra">Goal: <strong>{action.parameters.channel_goal.toLocaleString()} subscribers</strong></p>
                    )}
                  </>
                )}
                <div className="service-meta">
                  <IonChip className="service-chip">
                    <IonIcon icon={flashOutline} />
                    <IonLabel>Action</IonLabel>
                  </IonChip>
                </div>
              </div>
            </div>
          </IonCardContent>
        </IonCard>
      </div>
    );
  };

  const renderReaction = () => {
    const reactions = workflow?.reactions;
    
    if (!reactions || !Array.isArray(reactions) || reactions.length === 0) {
      return (
        <div className="chain-item">
          <div className="chain-badge then-badge">THEN</div>
          <IonCard className="chain-card empty-card">
            <IonCardContent>
              <p>No action configured</p>
            </IonCardContent>
          </IonCard>
        </div>
      );
    }

    // Afficher toutes les réactions
    return (
      <>
        {reactions.map((reaction, index) => (
          <div key={index} className="chain-item">
            <div className="chain-badge then-badge">
              THEN {reactions.length > 1 ? `${index + 1}` : ''}
            </div>
            <IonCard className="chain-card">
              <IonCardContent>
                <div className="service-content">
                  <div className="service-details">
                    <h3 className="service-name">{reaction.name}</h3>
                    <p className="service-description">{reaction.description}</p>
                    {/* Afficher l'ID du channel si disponible pour la réaction Discord Channel message */}
                    {reaction.route === '/discord/send-channel-message' && reaction.parameters && reaction.parameters.channel_id && (
                      <p className="service-meta-extra">Channel ID: <strong>{reaction.parameters.channel_id}</strong></p>
                    )}
                    <div className="service-meta">
                      <IonChip className="service-chip">
                        <IonIcon icon={flashOutline} />
                        <IonLabel>Reaction</IonLabel>
                      </IonChip>
                      <IonButton
                        fill="clear"
                        color="danger"
                        size="small"
                        onClick={() => handleDeleteReaction(index)}
                        className="delete-reaction-button"
                      >
                        <IonIcon icon={trashOutline} slot="icon-only" />
                      </IonButton>
                    </div>
                  </div>
                </div>
              </IonCardContent>
            </IonCard>
          </div>
        ))}
      </>
    );
  };

  return (
    <IonPage className="workflow-detail-page">
      <div className="animated-background"></div>
      <Header showAuthButtons={false} />
      <div className="main-content-wrapper">
        <IonContent fullscreen className="workflow-detail-container">

        {/* Header */}
        <div className="detail-header">
          <IonButton fill="clear" onClick={handleBack} className="back-button">
            <IonIcon icon={arrowBack} slot="start" />
            Back
          </IonButton>
        </div>

        {/* Workflow content */}
        <div className="workflow-content">
          <div className="workflow-header">
            <h1 className="workflow-title">
              {isLoading 
                ? 'Chargement...' 
                : workflow?.name || decodeURIComponent(workflowName) || 'Workflow'
              }
            </h1>
            {workflow?.description && (
              <p className="workflow-description">{workflow.description}</p>
            )}
          </div>

          <div className="workflow-chain no-connector">
            {/* Trigger */}
            {renderTrigger()}

            {workflow?.actions && Array.isArray(workflow.actions) && workflow.actions.length > 0 && renderReaction()}

            {workflow?.actions && Array.isArray(workflow.actions) && workflow.actions.length > 0 && (
              <div className="add-action-container">
                <IonButton
                  fill="solid"
                  className="add-action-button"
                  onClick={handleAddAction}
                >
                  <IonIcon icon={add} slot="start" />
                  Add reaction
                </IonButton>
              </div>
            )}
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
      </div>
      <BottomNavbar active="dashboard" />
    </IonPage>
  );
};

export default WorkflowDetail;
