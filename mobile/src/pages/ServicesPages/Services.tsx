/*
** EPITECH PROJECT, 2025
** AREA
** File description:
** Services.tsx
*/

import Header from "../../components/Header";
import BottomNavbar from "../../components/BottomNavbar";
import "../theme/Services.css";
import { useHistory } from "react-router-dom";
import { checkUserCredentials, fetchServices } from "../../servicesAPI";
import React, { useEffect, useState } from "react";

import {
  IonPage,
  IonContent,
  IonGrid,
  IonRow,
  IonCol,
  IonCard,
  IonCardContent,
  IonText,
} from "@ionic/react";

interface Service {
  id: number;
  name: string;
  description: string;
  logo: string;
  serviceKey: string;
  needAuth: boolean;
  actions_list: any[] | null;
  reactions_list: any[] | null;
}

const Services: React.FC = () => {
  const history = useHistory();
  const urlParams = new URLSearchParams(window.location.search);
  const mode = urlParams.get("mode");
  const workflowName = urlParams.get("workflow") || '';

  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingServices, setLoadingServices] = useState(true);

  useEffect(() => {
    const loadServices = async () => {
      try {
        setLoadingServices(true);
        const servicesData = await fetchServices();

        const formattedServices: Service[] = servicesData.map((service: any) => ({
          id: service.id,
          name: service.name,
          description: service.description || '',
          logo: service.icon_url || '/Logo-AREA.png',
          serviceKey: service.name.toLowerCase(),
          needAuth: service.need_auth || false,
          actions_list: service.actions_list || null,
          reactions_list: service.reactions_list || null
        }));

        setServices(formattedServices);
      } catch (error) {
        console.error('Error loading services:', error);
      } finally {
        setLoadingServices(false);
      }
    };

    loadServices();
  }, []);

  const handleServiceClick = async (service: Service) => {
    if (!workflowName.trim()) return;

    setLoading(true);
    try {
      const encodedName = encodeURIComponent(workflowName.trim());

      if (!service.needAuth) {
        history.push(`/choose-action-reaction?mode=${mode}&service=${service.id}&workflow=${encodedName}`, "forward");
        return;
      }

      const isConnected = await checkUserCredentials(service.serviceKey);

      if (isConnected) {
        history.push(`/choose-action-reaction?mode=${mode}&service=${service.id}&workflow=${encodedName}`, "forward");
      } else {
        history.push(`/connect?mode=${mode}&service=${service.id}&workflow=${encodedName}`, "forward");
      }
    } catch (error) {
      console.error('Erreur lors de la vérification de connexion:', error);
      const encodedName = encodeURIComponent(workflowName.trim());
      history.push(`/connect?mode=${mode}&service=${service.id}&workflow=${encodedName}`, "forward");
    } finally {
      setLoading(false);
    }
  };

  const getFilteredServices = () => {
    if (mode === 'if') {
      // Afficher uniquement les services avec actions_list non-NULL
      return services.filter((service: Service) => 
        service.actions_list !== null && 
        (Array.isArray(service.actions_list) ? service.actions_list.length > 0 : true)
      );
    } else {
      // Afficher uniquement les services avec reactions_list non-NULL
      return services.filter((service: Service) => 
        service.reactions_list !== null && 
        (Array.isArray(service.reactions_list) ? service.reactions_list.length > 0 : true)
      );
    }
  };

  return (
    <IonPage>
      <Header showAuthButtons={false} />
      <IonContent fullscreen className="services-content">
        <div className="animated-background" aria-hidden="true"></div>
        <div className="main-content-wrapper">
          <div className="main-content">
            <h2 className="page-title ion-text-center">
              Select {mode === "if" ? "an action" : "a reaction"} from
            </h2>
            <IonGrid className="ion-text-center">
              <IonRow className="services-row" justify-content-center>
                {getFilteredServices().map((service: Service) => (
                  <IonCol size="6" size-md="4" key={service.id}>
                    <IonCard
                      className={`service-card ${loading ? 'loading' : ''}`}
                      button
                      onClick={() => handleServiceClick(service)}
                      disabled={loading}
                    >
                      <div className="service-logo">
                        <img
                          src={service.logo}
                          alt={service.name}
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent && !parent.querySelector('.service-avatar')) {
                              const avatar = document.createElement('div');
                              avatar.className = 'service-avatar';
                              avatar.style.cssText = 'background-color: #A1887F; color: white; width: 50px; height: 50px; border-radius: 50%; font-size: 1.3rem; display: flex; align-items: center; justify-content: center; font-weight: bold;';
                              avatar.textContent = service.name.charAt(0).toUpperCase();
                              parent.appendChild(avatar);
                            }
                          }}
                        />
                      </div>
                      <IonCardContent>
                        <IonText className="service-name">{service.name}</IonText>
                        {loading && (
                          <div className="loading-indicator">
                            <IonText>Vérification...</IonText>
                          </div>
                        )}
                      </IonCardContent>
                    </IonCard>
                  </IonCol>
                ))}
              </IonRow>
            </IonGrid>
            <BottomNavbar active="new" />
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Services;
