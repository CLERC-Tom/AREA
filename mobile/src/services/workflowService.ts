/*
** EPITECH PROJECT, 2025
** AREA
** File description:
** workflowService.ts - Service pour gérer les appels API des workflows
*/
import { getApiUrl } from '../servicesAPI';

const API_BASE_URL = getApiUrl();

export interface WorkflowCreateRequest {
  name: string;
  description?: string;
}

export interface Workflow {
  id: number;
  user_id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  actions?: WorkflowAction[] | null;
  reactions?: WorkflowReaction[] | null;
}

export interface WorkflowAction {
  name: string;
  route: string;
  description: string;
  parameters?: {
    artist_name?: string;
    album_name?: string;
    channel_id?: string;
    channel_goal?: number;
    [key: string]: any;
  };
}

export interface WorkflowReaction {
  name: string;
  route: string;
  description: string;
  parameters?: {
    channel_id?: string;
    [key: string]: any;
  };
}

export interface WorkflowResponse {
  success: boolean;
  workflow?: Workflow;
  error?: string;
  message?: string;
}

export interface WorkflowListResponse {
  success: boolean;
  workflows?: Workflow[];
  count?: number;
  error?: string;
}

/**
 * Créer un nouveau workflow
 */
export const createWorkflow = async (workflowData: WorkflowCreateRequest): Promise<WorkflowResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/workflows/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Pour envoyer les cookies de session
      body: JSON.stringify(workflowData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Erreur HTTP: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('Erreur lors de la création du workflow:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

/**
 * Récupérer tous les workflows de l'utilisateur
 */
export const getUserWorkflows = async (): Promise<WorkflowListResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/workflows/list`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Erreur HTTP: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('Erreur lors de la récupération des workflows:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

/**
 * Mettre à jour un workflow
 */
export const updateWorkflow = async (workflowId: number, updateData: { name?: string; description?: string }): Promise<WorkflowResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/workflows/${workflowId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(updateData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Erreur HTTP: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('Erreur lors de la mise à jour du workflow:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

/**
 * Récupérer un workflow spécifique
 */
export const getWorkflow = async (workflowId: number): Promise<WorkflowResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/workflows/${workflowId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Erreur HTTP: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('Erreur lors de la récupération du workflow:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

/**
 * Récupérer un workflow par son nom
 */
export const getWorkflowByName = async (workflowName: string): Promise<WorkflowResponse> => {
  try {
    const workflowsResponse = await getUserWorkflows();

    if (!workflowsResponse.success || !workflowsResponse.workflows) {
      return {
        success: false,
        error: 'Impossible de récupérer les workflows'
      };
    }

    const workflow = workflowsResponse.workflows.find(w => w.name === workflowName);

    if (!workflow) {
      return {
        success: false,
        error: 'Workflow introuvable'
      };
    }
    return {
      success: true,
      workflow: workflow
    };
  } catch (error) {
    console.error('Erreur lors de la récupération du workflow par nom:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

/**
 * Activer/désactiver un workflow
 */
export const toggleWorkflow = async (workflowId: number): Promise<WorkflowResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/workflows/${workflowId}/toggle`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Erreur HTTP: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('Erreur lors de la mise à jour du workflow:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

/**
 * Supprimer un workflow
 */
export const deleteWorkflow = async (workflowId: number): Promise<{ success: boolean; message?: string; error?: string }> => {
  try {
    const response = await fetch(`${API_BASE_URL}/workflows/${workflowId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Erreur HTTP: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('Erreur lors de la suppression du workflow:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

/**
 * Mettre à jour les actions (trigger) d'un workflow
 */
export const updateWorkflowActions = async (workflowId: number, actionsData: WorkflowAction): Promise<WorkflowResponse> => {
  try {
    // Envoyer les données sous forme de liste
    const response = await fetch(`${API_BASE_URL}/workflows/${workflowId}/actions`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify([actionsData]) // Envoyer comme une liste
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Erreur HTTP: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('Erreur lors de la mise à jour des actions du workflow:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

/**
 * Mettre à jour les réactions d'un workflow
 */
export const updateWorkflowReactions = async (workflowId: number, reactionsData: WorkflowReaction): Promise<WorkflowResponse> => {
  try {
    // Récupérer les réactions existantes et ajouter la nouvelle
    const workflowResponse = await getWorkflow(workflowId);
    if (!workflowResponse.success || !workflowResponse.workflow) {
      throw new Error('Impossible de récupérer le workflow');
    }

    const existingReactions = workflowResponse.workflow.reactions || [];
    const updatedReactions = [...existingReactions, reactionsData];

    const response = await fetch(`${API_BASE_URL}/workflows/${workflowId}/reactions`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(updatedReactions)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Erreur HTTP: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('Erreur lors de la mise à jour des réactions du workflow:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

/**
 * Supprimer une réaction d'un workflow
 */
export const deleteReaction = async (workflowId: number, reactionIndex: number): Promise<WorkflowResponse> => {
  try {
    // Récupérer le workflow actuel
    const workflowResponse = await getWorkflow(workflowId);
    if (!workflowResponse.success || !workflowResponse.workflow) {
      throw new Error('Impossible de récupérer le workflow');
    }

    const existingReactions = workflowResponse.workflow.reactions || [];
    
    // Vérifier que l'index est valide
    if (reactionIndex < 0 || reactionIndex >= existingReactions.length) {
      throw new Error('Index de réaction invalide');
    }

    // Créer un nouveau tableau sans la réaction à supprimer
    const updatedReactions = existingReactions.filter((_, index) => index !== reactionIndex);

    // Mettre à jour le workflow avec les réactions filtrées
    const response = await fetch(`${API_BASE_URL}/workflows/${workflowId}/reactions`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(updatedReactions)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Erreur HTTP: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('Erreur lors de la suppression de la réaction:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

export const toggleAction = async (actionId: number): Promise<{ success: boolean; action?: WorkflowReaction; message?: string; error?: string }> => {
  try {
    const response = await fetch(`${API_BASE_URL}/workflows/actions/${actionId}/toggle`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Erreur HTTP: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'action:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de réseau'
    };
  }
};

export default {
  createWorkflow,
  getUserWorkflows,
  getWorkflow,
  getWorkflowByName,
  updateWorkflow,
  updateWorkflowActions,
  updateWorkflowReactions,
  toggleWorkflow,
  deleteWorkflow
};