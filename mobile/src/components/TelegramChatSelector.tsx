import React, { useEffect, useState } from 'react';
import {
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
  IonItem,
  IonLabel,
} from '@ionic/react';
import {
  getTelegramChats,
  getTelegramGroups,
  getTelegramBotChats,
  getTelegramBotGroups,
} from '../servicesAPI';

interface Chat {
  id: string;
  name: string;
  type?: string;
}

interface TelegramChatSelectorProps {
  reactionType: 'send-message' | 'send-message-bot' | 'send-group-message' | 'send-group-message-bot';
  value?: string;
  onChatSelect: (chatId: string, chatName: string) => void;
  label?: string;
  placeholder?: string;
}


const TelegramChatSelector: React.FC<TelegramChatSelectorProps> = ({
  reactionType,
  value,
  onChatSelect,
  label = 'Select Chat',
  placeholder = 'Choose a chat...',
}) => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadChats();
  }, [reactionType]);

  const loadChats = async () => {
    setLoading(true);
    setError(null);
    setChats([]);

    try {
      let data;

      switch (reactionType) {
        case 'send-message':
          data = await getTelegramChats();
          if (data.chats && Array.isArray(data.chats)) {
            setChats(data.chats);
          }
          break;

        case 'send-group-message':
          data = await getTelegramGroups();
          if (data.groups && Array.isArray(data.groups)) {
            setChats(data.groups);
          }
          break;

        case 'send-message-bot':
          data = await getTelegramBotChats();
          if (data.chats && Array.isArray(data.chats)) {
            setChats(data.chats);
          }
          break;

        case 'send-group-message-bot':
          data = await getTelegramBotGroups();
          if (data.groups && Array.isArray(data.groups)) {
            setChats(data.groups);
          }
          break;

        default:
          setError('Type de réaction invalide');
      }
    } catch (err) {
      console.error('Erreur lors du chargement des chats:', err);
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (chatId: string) => {
    const selectedChat = chats.find(chat => chat.id === chatId);
    if (selectedChat) {
      onChatSelect(chatId, selectedChat.name);
    }
  };

  if (loading) {
    return (
      <IonItem>
        <IonLabel>{label}</IonLabel>
        <IonSpinner name="circular" />
      </IonItem>
    );
  }

  if (error) {
    return (
      <IonItem>
        <IonLabel color="danger">
          <IonText>Erreur: {error}</IonText>
        </IonLabel>
      </IonItem>
    );
  }

  if (chats.length === 0) {
    return (
      <IonItem>
        <IonLabel>
          <IonText color="medium">Aucun chat disponible</IonText>
        </IonLabel>
      </IonItem>
    );
  }

  return (
    <IonItem>
      <IonLabel>{label}</IonLabel>
      <IonSelect
        value={value}
        placeholder={placeholder}
        onIonChange={(e) => handleChange(e.detail.value)}
        interface="popover"
      >
        {chats.map((chat) => (
          <IonSelectOption key={chat.id} value={chat.id}>
            {chat.name}
          </IonSelectOption>
        ))}
      </IonSelect>
    </IonItem>
  );
};

export default TelegramChatSelector;
