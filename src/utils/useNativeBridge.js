import { useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Network } from '@capacitor/network';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Geolocation } from '@capacitor/geolocation';

const REMINDERS_STORAGE_KEY = 'pa_event_reminders_v1';

export function getSavedReminders() {
  try {
    return JSON.parse(localStorage.getItem(REMINDERS_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveRemindersMap(map) {
  try {
    localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignora falha de quota
  }
}

function buildNumericId(rawId) {
  const str = String(rawId || '1');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 2000000000;
  }
  return Math.max(1000, Math.abs(hash));
}

function parseEventTriggerDate(dateStr, timeStr) {
  let year;
  let month;
  let day;

  if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr))) {
    const [y, m, d] = String(dateStr).split('-').map(Number);
    year = y;
    month = m - 1;
    day = d;
  } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(String(dateStr))) {
    const [d, m, y] = String(dateStr).split('/').map(Number);
    year = y;
    month = m - 1;
    day = d;
  } else {
    return new Date(Date.now() + 10 * 1000);
  }

  const [hours, minutes] = String(timeStr || '09:00')
    .split(':')
    .map((n) => parseInt(n, 10) || 0);

  const eventDate = new Date(year, month, day, hours, minutes, 0);
  const oneHourBefore = new Date(eventDate.getTime() - 60 * 60 * 1000);
  if (oneHourBefore.getTime() <= Date.now() + 15000) {
    return new Date(Date.now() + 10 * 1000);
  }
  return oneHourBefore;
}

export async function scheduleEventReminder(eventItem) {
  if (!eventItem?.id) return { ok: false };

  const notifId = buildNumericId(eventItem.id);
  const triggerAt = parseEventTriggerDate(eventItem.date, eventItem.time);
  const title = `📅 Lembrete: ${eventItem.title}`;
  const body = `${eventItem.date}${eventItem.time ? ` às ${eventItem.time}` : ''} • 📍 ${
    eventItem.location || 'Alcântara - MA'
  }`;

  try {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display === 'granted') {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: notifId,
            title,
            body,
            schedule: { at: triggerAt },
            smallIcon: 'ic_stat_icon_config_sample',
          },
        ],
      });
    } else if ('Notification' in window) {
      const webPerm = await Notification.requestPermission();
      if (webPerm === 'granted') {
        const delay = Math.min(triggerAt.getTime() - Date.now(), 2147483647);
        setTimeout(() => {
          new Notification(title, { body, icon: '/icon.svg' });
        }, Math.max(2000, delay));
      }
    }
  } catch {
    if ('Notification' in window && Notification.permission !== 'denied') {
      try {
        const webPerm = await Notification.requestPermission();
        if (webPerm === 'granted') {
          const delay = Math.min(triggerAt.getTime() - Date.now(), 2147483647);
          setTimeout(() => {
            new Notification(title, { body, icon: '/icon.svg' });
          }, Math.max(2000, delay));
        }
      } catch {
        // Segue com persistência local
      }
    }
  }

  const current = getSavedReminders();
  current[String(eventItem.id)] = {
    notifId,
    title: eventItem.title,
    triggerAt: triggerAt.toISOString(),
  };
  saveRemindersMap(current);

  return { ok: true, triggerAt };
}

export async function cancelEventReminder(eventId) {
  const current = getSavedReminders();
  const entry = current[String(eventId)];

  if (entry?.notifId) {
    try {
      await LocalNotifications.cancel({
        notifications: [{ id: entry.notifId }],
      });
    } catch {
      // Ignora erro fora do ambiente nativo
    }
  }

  delete current[String(eventId)];
  saveRemindersMap(current);
  return { ok: true };
}

export async function getCurrentUserCoords() {
  try {
    const perm = await Geolocation.requestPermissions();
    if (perm.location === 'granted' || perm.coarseLocation === 'granted') {
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 8000,
      });
      return {
        ok: true,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };
    }
  } catch {
    // Fallback para API Web Geolocation
  }

  if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            ok: true,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          }),
        () => resolve({ ok: false }),
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });
  }

  return { ok: false };
}

export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number'
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistanceLabel(km) {
  if (typeof km !== 'number' || Number.isNaN(km)) return null;
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function useNativeBridge({
  hasOpenModal,
  closeModal,
  activeTab,
  setActiveTab,
}) {
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    let netListener;
    let backListener;

    Network.getStatus()
      .then((status) => setIsOffline(!status.connected))
      .catch(() => {});

    Network.addListener('networkStatusChange', (status) => {
      setIsOffline(!status.connected);
    })
      .then((handle) => {
        netListener = handle;
      })
      .catch(() => {});

    CapApp.addListener('backButton', () => {
      if (hasOpenModal) {
        closeModal();
      } else if (activeTab !== 'inicio') {
        setActiveTab('inicio');
      } else {
        CapApp.exitApp();
      }
    })
      .then((handle) => {
        backListener = handle;
      })
      .catch(() => {});

    return () => {
      if (netListener) netListener.remove();
      if (backListener) backListener.remove();
    };
  }, [hasOpenModal, closeModal, activeTab, setActiveTab]);

  return { isOffline };
}