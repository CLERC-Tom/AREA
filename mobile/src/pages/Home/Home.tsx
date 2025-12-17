import React, { useEffect, useState } from 'react';
import {
  IonPage,
  IonContent,
  IonButton,
  IonItem,
  IonLabel,
  IonToast,
  IonIcon,
  useIonViewWillEnter
} from '@ionic/react';
import { useHistory, useLocation } from 'react-router-dom';
import { trash, refresh } from 'ionicons/icons';
import Header from '../../components/Header';
import BottomNavbar from '../../components/BottomNavbar';
import Toggle from '../../components/Toggle';
import { getUserWorkflows, toggleWorkflow, deleteWorkflow, Workflow } from '../../services/workflowService';
import { fetchServices } from '../../servicesAPI';
import '../theme/Home.css';

interface Service {
  id: number;
  name: string;
  description: string;
  icon_url: string;
  actions_list?: any[];
  reactions_list?: any[];
  need_auth?: boolean;
}

const Home: React.FC = () => {
  const history = useHistory();
  const location = useLocation();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showToast, setShowToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [toastColor, setToastColor] = useState<string>('success');

  useEffect(() => {
    loadWorkflows();
    loadServices();
  }, []);

  useEffect(() => {
    if (location.pathname === '/home') {
      loadWorkflows();
    }
  }, [location.pathname]);

  useIonViewWillEnter(() => {
    loadWorkflows();
  });

  const loadWorkflows = async () => {
    setIsLoading(true);
    try {
      const response = await getUserWorkflows();
      if (response.success && response.workflows) {
        setWorkflows(response.workflows);
      } else {
        console.error('Error loading workflows:', response.error);
      }
    } catch (error) {
      console.error('Error loading workflows:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadServices = async () => {
    try {
      const servicesData = await fetchServices();
      if (servicesData) {
        setServices(servicesData);
      }
    } catch (error) {
      console.error('Error loading services:', error);
    }
  };

  const getServiceForWorkflow = (workflow: Workflow): Service | null => {
    if (!workflow.actions || workflow.actions.length === 0) return null;

    const action = workflow.actions[0];
    const route = action.route?.toLowerCase() || '';
    const name = action.name?.toLowerCase() || '';
    return services.find(service => {
      const serviceName = service.name.toLowerCase();
      return route.includes(serviceName) || name.includes(serviceName);
    }) || null;
  };

  const handleWorkflowToggle = async (workflowId: number) => {
    try {
      const response = await toggleWorkflow(workflowId);

      if (response.success && response.workflow) {
        setWorkflows(prev =>
          prev.map(w => w.id === workflowId ? { ...w, is_active: response.workflow!.is_active } : w )
        );

        setToastMessage(response.message || 'Workflow status updated');
        setToastColor('success');
        setShowToast(true);
      } else {
        throw new Error(response.error || 'Error updating workflow');
      }
    } catch (error) {
      console.error('Error toggling workflow:', error);
      setToastMessage(error instanceof Error ? error.message : 'Error updating workflow');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const handleDeleteWorkflow = async (workflowId: number, workflowName: string) => {
    if (!confirm(`Are you sure you want to delete the workflow "${workflowName}"? This action is irreversible.`)) {
      return;
    }

    try {
      const response = await deleteWorkflow(workflowId);
      if (response.success) {
        // Remove workflow from local list
        setWorkflows(prev => prev.filter(w => w.id !== workflowId));
        setToastMessage(response.message || 'Workflow deleted successfully');
        setToastColor('success');
        setShowToast(true);
      } else {
        throw new Error(response.error || 'Error deleting workflow');
      }
    } catch (error) {
      console.error('Error deleting workflow:', error);
      setToastMessage(error instanceof Error ? error.message : 'Error deleting workflow');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const handleAddMocktarea = () => {
    history.push('/createworkflow');
  };

  const handleWorkflowClick = (workflowName: string) => {
    const encodedWorkflowName = encodeURIComponent(workflowName);
    history.push(`/home/${encodedWorkflowName}`);
  };

  return (
    <IonPage className="home-page">
      <div className="animated-background"></div>
      <Header showAuthButtons={false} />
      <div className="main-content-wrapper">
        <IonContent fullscreen className="home-content">
          <div className="home-container">

            {isLoading ? (
              <div className="loading-state">
                <div className="loader-spinner"></div>
                <p className="loading-text">Loading workflows...</p>
              </div>
            ) : workflows.length === 0 ? (
              /* Empty state message */
              <div className="empty-state">
                <div className="empty-icon">
                  <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h2 className="empty-state-title">No workflows yet</h2>
                <p className="empty-state-subtitle">Create your first workflow to automate tasks and connect your favorite services</p>
                <IonButton
                  className="create-workflow-btn primary-btn"
                  fill="solid"
                  onClick={handleAddMocktarea}
                >
                  Create my first workflow
                </IonButton>
              </div>
            ) : (
              /* Workflows list */
              <>
                {/* Page Header */}
                <div className="page-header">
                  <div className="header-content">
                    <h1 className="page-title">My Moktarea</h1>
                  </div>
                </div>

                {/* Stats Cards */}
                <div className="stats-section">
                  <div className="stat-card total">
                    <div className="stat-icon">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                    <div className="stat-content">
                      <div className="stat-value">{workflows.length}</div>
                      <div className="stat-label">Total</div>
                    </div>
                  </div>

                  <div className="stat-card active">
                    <div className="stat-icon">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <div className="stat-content">
                      <div className="stat-value">{workflows.filter(w => w.is_active).length}</div>
                      <div className="stat-label">Active</div>
                    </div>
                  </div>

                  <div className="stat-card inactive">
                    <div className="stat-icon">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="stat-content">
                      <div className="stat-value">{workflows.filter(w => !w.is_active).length}</div>
                      <div className="stat-label">Inactive</div>
                    </div>
                  </div>
                </div>

                {/* Workflows Grid */}
                <div className="workflows-grid">
                  {workflows.map((workflow, index) => {
                    const workflowService = getServiceForWorkflow(workflow);
                    return (
                    <div
                      key={workflow.id}
                      className={`workflow-card ${workflow.is_active ? 'active' : 'inactive'}`}
                      onClick={(e: React.MouseEvent) => {
                        const target = e.target as HTMLElement | null;
                        if (target && target.closest && target.closest('.workflow-controls')) return;
                        handleWorkflowClick(workflow.name);
                      }}
                    >
                      <div className="workflow-card-header">
                        <div className="workflow-icon-wrapper">
                          <div className={`workflow-icon ${workflowService ? 'has-image' : `icon-${index % 4}`}`}>
                            {workflowService && workflowService.icon_url ? (
                              <img
                                src={workflowService.icon_url}
                                alt={workflowService.name}
                                className="service-logo"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : (
                              <svg viewBox="0 0 24 24" fill="currentColor">
                                {index % 4 === 0 ? (
                                  <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                                ) : index % 4 === 1 ? (
                                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                ) : index % 4 === 2 ? (
                                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                ) : (
                                  <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z" />
                                )}
                              </svg>
                            )}
                          </div>
                        </div>
                        <div className="workflow-status">
                          <span className={`status-badge ${workflow.is_active ? 'active' : 'inactive'}`}>
                            {workflow.is_active ? 'Actif' : 'Inactif'}
                          </span>
                        </div>
                      </div>

                      <div className="workflow-card-body">
                        <h3 className="workflow-name">{workflow.name}</h3>
                        {workflow.description && (
                          <p className="workflow-description">{workflow.description}</p>
                        )}

                        <div className="workflow-info">
                          <div className="info-item">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            <span>{workflow.actions?.length || 0} actions</span>
                          </div>
                          <div className="info-item">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
                            </svg>
                            <span>{workflow.reactions?.length || 0} reactions</span>
                          </div>
                        </div>
                      </div>

                      <div className="workflow-card-footer workflow-controls">
                        <div onClick={(e) => e.stopPropagation()}>
                          <Toggle
                            checked={workflow.is_active}
                            onChange={() => handleWorkflowToggle(workflow.id)}
                          />
                        </div>
                        <IonButton
                          fill="clear"
                          className="delete-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteWorkflow(workflow.id, workflow.name);
                          }}
                        >
                          <IonIcon icon={trash} slot="icon-only" />
                        </IonButton>
                      </div>
                    </div>
                  );
                  })}
                </div>

                {/* Floating Action Button */}
                <div className="fab-container">
                  <IonButton
                    className="create-workflow-btn"
                    fill="solid"
                    onClick={handleAddMocktarea}
                  >
                    <span>New Moktarea</span>
                  </IonButton>
                </div>
              </>
            )}

          </div>

          {/* Toast pour les notifications */}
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

export default Home;