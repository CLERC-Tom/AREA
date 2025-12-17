import { getApiUrl } from '../servicesAPI';

export async function handleLoginService(email: string, password: string): Promise<any> {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    credentials: "include",
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Erreur de connexion");
  }

  return data;
}

export async function handleSignupService(email: string, password: string, fullname?: string): Promise<any> {
  const apiUrl = getApiUrl();

  const body: any = { email, password };
  if (fullname) body.fullname = fullname;

  const res = await fetch(`${apiUrl}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    credentials: "include",
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Erreur lors de l'inscription");
  }

  return data;
}

export async function handleLogoutService(): Promise<void> {
  const apiUrl = getApiUrl();

  try {
    await fetch(`${apiUrl}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
  } catch (error) {
    console.warn("Erreur lors de la déconnexion du serveur:", error);
  }
}

export async function checkAuthService(): Promise<any> {
  const apiUrl = getApiUrl();

  const res = await fetch(`${apiUrl}/auth/me`, {
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Non authentifié");
  }

  return await res.json();
}

export function handleGithubAuthService(): void {
  const apiUrl = getApiUrl();

  window.location.href = `${apiUrl}/auth/github`;
}