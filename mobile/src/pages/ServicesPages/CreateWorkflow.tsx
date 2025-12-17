/*
** EPITECH PROJECT, 2025
** AREA
** File description:
** CreateWorkflow.tsx
*/

import React, { useEffect, useState } from 'react';
import {
  IonPage,
  IonContent,
  IonButton,
  IonInput,
  IonTextarea,
  IonItem,
  IonLabel,
  IonToast
} from '@ionic/react';
import { useHistory } from 'react-router-dom';
import Header from '../../components/Header';
import BottomNavbar from '../../components/BottomNavbar';
import { createWorkflow, WorkflowCreateRequest } from '../../services/workflowService';
import '../theme/CreateWorkflow.css';

const CreateWorkflow: React.FC = () => {
  const history = useHistory();

  const [workflowName, setWorkflowName] = useState('');
  const [workflowDescription, setWorkflowDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState<'success' | 'danger'>('success');

  // Nettoyage localStorage au montage
  useEffect(() => {
    localStorage.removeItem('triggerName');
    localStorage.removeItem('triggerDescription');
    localStorage.removeItem('reactionName');
    localStorage.removeItem('reactionDescription');
  }, []);

  const handleCreateWorkflowClick = async () => {
    if (!workflowName.trim()) {
      setToastMessage('Please enter a workflow name');
      setToastColor('danger');
      setShowToast(true);
      return;
    }

    setIsLoading(true);

    try {
      const workflowData: WorkflowCreateRequest = {
        name: workflowName.trim(),
        description: workflowDescription.trim() || undefined
      };

      const response = await createWorkflow(workflowData);

      if (response.success && response.workflow) {
        console.log('Workflow created:', response.workflow);

        setToastMessage(`Workflow "${workflowName}" created successfully!`);
        setToastColor('success');
        setShowToast(true);

        // Redirection vers la sélection du trigger
        const encodedName = encodeURIComponent(workflowName.trim());
        setTimeout(() => {
          history.push(`/services?mode=if&workflow=${encodedName}`, 'forward');
        }, 1500);
      } else {
        throw new Error(response.error || 'Error creating workflow');
      }
    } catch (error) {
      console.error('Workflow creation error:', error);
      setToastMessage(error instanceof Error ? error.message : 'Unknown error');
      setToastColor('danger');
      setShowToast(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <IonPage>
      <Header showAuthButtons={false} />
      <IonContent fullscreen>
        <div className="animated-background"></div>
        <div className="main-content-wrapper">
          <div className="main-content createworkflow-page">
            <h2 className="choose-title">Setup your moktarea!</h2>

            {/* Formulaire */}
            <div className="workflow-form">
              <IonItem className="form-item">
                <IonLabel position="stacked">Workflow name *</IonLabel>
                <IonInput
                  value={workflowName}
                  placeholder="Choose a name"
                  onIonInput={(e) => setWorkflowName(e.detail.value!)}
                  className="workflow-input"
                />
              </IonItem>

              <IonItem className="form-item">
                <IonLabel position="stacked">Description (optional)</IonLabel>
                <IonTextarea
                  value={workflowDescription}
                  placeholder="Describe your workflow"
                  onIonInput={(e) => setWorkflowDescription(e.detail.value!)}
                  rows={3}
                  className="workflow-textarea"
                />
              </IonItem>
            </div>

            {/* Bouton de création */}
            <div className="button-group">
              {workflowName.trim() && (
                <IonButton
                  className="btn-primary"
                  expand="block"
                  onClick={handleCreateWorkflowClick}
                  disabled={isLoading}
                >
                  <span className="mode-btn__label">
                    {isLoading ? 'Creating...' : 'Create moktarea'}
                  </span>
                </IonButton>
              )}
            </div>

            <BottomNavbar active="new" />
          </div>
        </div>

        {/* Notifications */}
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

export default CreateWorkflow;
