import React, { useEffect, useState } from 'react';
import { useLocation, useHistory } from 'react-router-dom';
import { IonPage, IonContent, IonToast } from '@ionic/react';
import Header from '../../components/Header';
import BottomNavbar from '../../components/BottomNavbar';
import { fetchServices } from '../../servicesAPI';
import { getWorkflowByName, updateWorkflowActions, updateWorkflowReactions } from '../../services/workflowService';
import '../theme/ChooseTriggerOrReaction.css';

interface Item {
  id?: string;
  name: string;
  description?: string;
  route?: string;
}

interface Service {
  id: number;
  name: string;
  icon_url: string;
  actions_list: Item[];
  reactions_list: Item[];
}

const ChooseTriggerOrReaction: React.FC = () => {
  const location = useLocation();
  const history = useHistory();
  const searchParams = new URLSearchParams(location.search);

  const serviceId = searchParams.get('service') || '';
  const mode = searchParams.get('mode') || '';
  const workflowName = searchParams.get('workflow') || '';

  console.log('ChooseTriggerOrReaction - URL params:', { serviceId, mode, workflowName });
  console.log('ChooseTriggerOrReaction - Full URL:', location.pathname + location.search);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentService, setCurrentService] = useState<Service | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState<'success' | 'danger'>('success');

  useEffect(() => {
    const loadData = async () => {
      try {
        console.log('ChooseTriggerOrReaction - Loading data for:', { serviceId, mode, workflowName });
        const services: Service[] = await fetchServices();
        console.log('ChooseTriggerOrReaction - Services fetched:', services);

        // trouver le service correspondant
        const service = services.find(
          (s) => String(s.id) === serviceId || s.name.toLowerCase() === serviceId.toLowerCase()
        );

        console.log('ChooseTriggerOrReaction - Service found:', service);

        if (!service) {
          console.error('ChooseTriggerOrReaction - No service found for:', serviceId);
          setItems([]);
          setCurrentService(null);
          setLoading(false);
          return;
        }

        setCurrentService(service);
        const list = mode === 'if' ? service.actions_list : service.reactions_list;
        console.log('ChooseTriggerOrReaction - Items list:', list);
        setItems(list || []);
      } catch (err) {
        console.error("Erreur lors du chargement des services:", err);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [serviceId, mode]);

  const handleSelect = async (itemIndex: number) => {
    const selected = items[itemIndex];
    if (!selected || !currentService || !workflowName) return;

    setSaving(true);

    try {
      const workflowResponse = await getWorkflowByName(decodeURIComponent(workflowName));

      if (!workflowResponse.success || !workflowResponse.workflow) {
        throw new Error('Workflow introuvable');
      }

      const workflowId = workflowResponse.workflow.id;

      if (mode === 'if') {
        // Vérifier si c'est l'action "Is listening an Artist" qui nécessite une configuration
        if (selected.route === '/spotify/current-artist') {
          setSaving(false);
          const encoded = encodeURIComponent(workflowName);
          const serviceEncoded = encodeURIComponent(currentService.name);
          history.push(`/spotify-artist-config?workflow=${encoded}&service=${serviceEncoded}`);
          return;
        }

        // Vérifier si c'est l'action "Is listening an Album" qui nécessite une configuration
        if (selected.route === '/spotify/current-album') {
          setSaving(false);
          const encoded = encodeURIComponent(workflowName);
          const serviceEncoded = encodeURIComponent(currentService.name);
          history.push(`/spotify-album-config?workflow=${encoded}&service=${serviceEncoded}`);
          return;
        }

        if (selected.route === '/youtube/check-subscribers' ||
            selected.name.toLowerCase().includes('subscriber') && selected.name.toLowerCase().includes('goal')) {
          setSaving(false);
          const encoded = encodeURIComponent(workflowName);
          const serviceEncoded = encodeURIComponent(currentService.name);
          history.push(`/youtube-subscriber-config?workflow=${encoded}&service=${serviceEncoded}`);
          return;
        }

        // Sauvegarder l'action (trigger)
        const actionsData = {
          name: selected.name,
          route: selected.route || `/api/${currentService.name.toLowerCase()}/${selected.id}`,
          description: selected.description || `Trigger: ${selected.name}`
        };

        const response = await updateWorkflowActions(workflowId, actionsData);

        if (!response.success) {
          throw new Error(response.error || 'Erreur lors de la sauvegarde du trigger');
        }

        localStorage.setItem('triggerName', selected.name);

        setToastMessage('Trigger sauvegardé avec succès!');
        setToastColor('success');
        setShowToast(true);

      } else if (mode === 'then') {
        if (selected.route === '/discord/send-channel-message') {
          setSaving(false);
          const encoded = encodeURIComponent(workflowName);
          const serviceEncoded = encodeURIComponent(currentService.name);
          history.push(`/discord-channel-config?workflow=${encoded}&service=${serviceEncoded}`);
          return;
        }

        const telegramReactions = [
          '/telegram/send-message',
          '/telegram/send-message-bot',
          '/telegram/send-group-message',
          '/telegram/send-group-message-bot'
        ];

        if (selected.route && telegramReactions.includes(selected.route)) {
          setSaving(false);
          const encoded = encodeURIComponent(workflowName);
          const routeEncoded = encodeURIComponent(selected.route);
          const nameEncoded = encodeURIComponent(selected.name);
          history.push(`/telegram-reaction-config?workflow=${encoded}&route=${routeEncoded}&name=${nameEncoded}`);
          return;
        }

        const reactionsData = {
          name: selected.name,
          route: selected.route || `/api/${currentService.name.toLowerCase()}/${selected.id}`,
          description: selected.description || `Reaction: ${selected.name}`
        };

        const response = await updateWorkflowReactions(workflowId, reactionsData);
        if (!response.success) {
          throw new Error(response.error || 'Erreur lors de la sauvegarde de la réaction');
        }

        localStorage.setItem('reactionName', selected.name);
        setToastMessage('Réaction sauvegardée avec succès!');
        setToastColor('success');
        setShowToast(true);
      }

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

  return (
    <IonPage>
      <Header showAuthButtons={false} />
      <IonContent fullscreen>
        <div className="animated-background"></div>
        <div className="main-content-wrapper">
          <div className="main-content">
            <h2 className="choose-title">
              Select {mode === 'if' ? 'an action' : 'a reaction'} from
            </h2>

            {loading ? (
              <p className="loading-message">Chargement...</p>
            ) : (
              <div className="trigger-list">
                {items.map((item, index) => (
                  <div key={`${item.name}-${index}`} className="trigger-card">
                    <h3>{item.name}</h3>
                    <button
                      className="btn-primary"
                      onClick={() => handleSelect(index)}
                      disabled={saving}
                    >
                      {saving ? 'Sauvegarde...' : 'Sélectionner'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {!loading && items.length === 0 && (
              <p className="error-message">No data for this service or mode.</p>
            )}

            <BottomNavbar active="new" />
          </div>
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
    </IonPage>
  );
};

export default ChooseTriggerOrReaction;
