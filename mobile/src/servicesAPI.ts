import { Capacitor } from "@capacitor/core";

export function getApiUrl(): string {
  const hostname = window.location.hostname;
  if (Capacitor.isNativePlatform()) {
    // IP de ton serveur local
    const apiUrl = "http://10.79.216.25:8080";
    console.log(`APK using API URL: ${apiUrl}`);
    return apiUrl;
  } else {
    return `http://${hostname}:8080`;
  }
}

export async function fetchServices() {
  const apiUrl = getApiUrl();
  console.log('Fetching services from:', apiUrl);

  try {
    const res = await fetch(`${apiUrl}/database/services`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    console.log('Services response status:', res.status);

    if (!res.ok) {
      console.error('Services fetch failed:', res.status, res.statusText);
      throw new Error("Erreur lors de la récupération des services");
    }

    const data = await res.json();
    console.log('Services data received:', data);
    return data;
  } catch (error) {
    console.error('Services fetch error:', error);
    throw error;
  }
}

export async function getSpotifyUserInfo() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/spotify/me`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    if (res.status === 401) {
      return null;
    }
    throw new Error("Erreur lors de la récupération des informations Spotify");
  }

  return await res.json();
}

export async function getDiscordUserInfo() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/discord/me`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    if (res.status === 401) {
      return null;
    }
    throw new Error("Erreur lors de la récupération des informations Discord");
  }

  return await res.json();
}

export async function getYouTubeUserInfo() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/youtube/me`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    if (res.status === 401) {
      return null;
    }
    throw new Error("Erreur lors de la récupération des informations YouTube");
  }

  return await res.json();
}

export function getSpotifyLoginUrl(redirectPath?: string): string {
  const apiUrl = getApiUrl();
  const url = `${apiUrl}/spotify/login`;
  if (redirectPath) {
    return `${url}?redirect=${encodeURIComponent(redirectPath)}`;
  }
  return url;
}

export function getDiscordLoginUrl(redirectPath?: string): string {
  const apiUrl = getApiUrl();
  const url = `${apiUrl}/discord/login`;
  if (redirectPath) {
    return `${url}?redirect=${encodeURIComponent(redirectPath)}`;
  }
  return url;
}

export function getYouTubeLoginUrl(redirectPath?: string): string {
  const apiUrl = getApiUrl();
  const url = `${apiUrl}/youtube/login`;
  if (redirectPath) {
    return `${url}?redirect=${encodeURIComponent(redirectPath)}`;
  }
  return url;
}

export async function disconnectSpotify() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/spotify/disconnect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Erreur lors de la déconnexion de Spotify");
  }

  return await res.json();
}

export async function disconnectDiscord() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/discord/disconnect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Erreur lors de la déconnexion de Discord");
  }

  return await res.json();
}

export async function disconnectYouTube() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/youtube/disconnect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Erreur lors de la déconnexion de YouTube");
  }

  return await res.json();
}

export async function checkUserAuthentication() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/auth/me`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    return null;
  }

  return await res.json();
}

export async function checkUserCredentials(serviceKey: string): Promise<boolean> {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/auth/check-service-connection`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ serviceKey })
  });

  if (!res.ok) {
    return false;
  }

  const data = await res.json();
  return data.connected === true;
}

// ==================== Telegram API ====================

export async function getTelegramUserInfo() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/telegram/me`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    if (res.status === 401) {
      return null;
    }
    throw new Error("Erreur lors de la récupération des informations Telegram");
  }

  return await res.json();
}

export async function sendTelegramCode(phone: string) {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/telegram/send-code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ phone }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to send verification code");
  }

  return await res.json();
}

export async function verifyTelegramCode(phone: string, code: string) {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/telegram/verify-code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ phone, code }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to verify code");
  }

  return await res.json();
}

export async function disconnectTelegram() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/telegram/disconnect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Failed to disconnect Telegram");
  }

  return await res.json();
}

// Récupérer les chats privés (Telethon)
export async function getTelegramChats() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/telegram/get-chats`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch Telegram chats");
  }

  return await res.json();
}

// Récupérer les groupes/channels (Telethon)
export async function getTelegramGroups() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/telegram/get-groups`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch Telegram groups");
  }

  return await res.json();
}

// Récupérer les chats du bot
export async function getTelegramBotChats() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/telegram/get-bot-chats`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch Telegram bot chats");
  }

  return await res.json();
}

// Récupérer les groupes du bot
export async function getTelegramBotGroups() {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/telegram/get-bot-groups`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch Telegram bot groups");
  }

  return await res.json();
}
