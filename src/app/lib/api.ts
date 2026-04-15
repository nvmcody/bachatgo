import { Capacitor } from "@capacitor/core";

const API_BASE_URL_STORAGE_KEY = "bachatgo_api_base_url";
const WEB_API_BASE_URL = "http://localhost:5000/api";
const NATIVE_ANDROID_API_BASE_URL = "http://10.0.2.2:5000/api";

export function getApiBaseUrl() {
  const stored = localStorage.getItem(API_BASE_URL_STORAGE_KEY);
  if (stored) {
    return stored;
  }

  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android") {
    return NATIVE_ANDROID_API_BASE_URL;
  }

  return WEB_API_BASE_URL;
}

export function setApiBaseUrlOverride(url: string) {
  const normalized = url.trim().replace(/\/$/, "");
  localStorage.setItem(API_BASE_URL_STORAGE_KEY, normalized);
}

export function clearApiBaseUrlOverride() {
  localStorage.removeItem(API_BASE_URL_STORAGE_KEY);
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: localStorage.getItem("token") || "",
      ...(init?.headers || {}),
    },
  });

  const raw = await response.text();
  let data;

  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { message: raw || "Request failed" };
  }

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data as T;
}
