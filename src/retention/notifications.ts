import type { NotificationSettings } from '../types/retention';

export function getNotificationPermission(): NotificationSettings['permission'] {
  if (typeof globalThis === 'undefined' || typeof globalThis.Notification === 'undefined') {
    return 'unsupported';
  }
  const perm = globalThis.Notification.permission;
  if (perm === 'granted' || perm === 'denied' || perm === 'default') {
    return perm;
  }
  return 'unsupported';
}

// Opt-in respetuoso y escaso: máximo un aviso diario o alerta de racha en riesgo
export async function requestSparseNotificationOptIn(
  settings: NotificationSettings
): Promise<NotificationSettings> {
  const nowIso = new Date().toISOString();

  if (typeof globalThis === 'undefined' || typeof globalThis.Notification === 'undefined') {
    return {
      ...settings,
      enabled: false,
      permission: 'unsupported',
      dailyClimbReminder: false,
      streakProtectionAlert: false,
      weeklyLeagueSummary: false,
      lastPromptedIso: nowIso,
    };
  }

  const currentPermission = getNotificationPermission();

  if (currentPermission === 'granted') {
    return {
      ...settings,
      enabled: true,
      permission: 'granted',
      dailyClimbReminder: true,
      streakProtectionAlert: true,
      lastPromptedIso: nowIso,
    };
  }

  if (currentPermission === 'denied') {
    return {
      ...settings,
      enabled: false,
      permission: 'denied',
      dailyClimbReminder: false,
      streakProtectionAlert: false,
      weeklyLeagueSummary: false,
      lastPromptedIso: nowIso,
    };
  }

  try {
    const result = await globalThis.Notification.requestPermission();
    if (result === 'granted') {
      return {
        ...settings,
        enabled: true,
        permission: 'granted',
        dailyClimbReminder: true,
        streakProtectionAlert: true,
        weeklyLeagueSummary: settings.weeklyLeagueSummary,
        lastPromptedIso: nowIso,
      };
    }

    return {
      ...settings,
      enabled: false,
      permission: result === 'denied' ? 'denied' : 'default',
      dailyClimbReminder: false,
      streakProtectionAlert: false,
      weeklyLeagueSummary: false,
      lastPromptedIso: nowIso,
    };
  } catch {
    return {
      ...settings,
      enabled: false,
      permission: 'denied',
      dailyClimbReminder: false,
      streakProtectionAlert: false,
      weeklyLeagueSummary: false,
      lastPromptedIso: nowIso,
    };
  }
}

export function sendTestLocalNotification(title: string, body: string): boolean {
  if (getNotificationPermission() !== 'granted') {
    return false;
  }

  try {
    new globalThis.Notification(title, {
      body,
      tag: 'cimas-sparse-reminder',
    });
    return true;
  } catch {
    return false;
  }
}
