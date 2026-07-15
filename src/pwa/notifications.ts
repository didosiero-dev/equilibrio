/**
 * Notificaciones locales del navegador.
 *
 * Limitaciones en una PWA alojada en GitHub Pages:
 * - Solo funcionan mientras la pestaña o la PWA está abierta (no hay servidor push).
 * - En iOS requieren instalar la app en la pantalla de inicio (iOS 16.4+) y no
 *   garantizan avisos en segundo plano.
 * - El usuario debe conceder permiso explícito; puede revocarlo desde el navegador.
 * Por eso las usamos como refuerzo, no como único recordatorio: dentro de la app
 * siempre mostramos una tarjeta destacada.
 */
export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!notificationsSupported()) return 'denied';
  return Notification.requestPermission();
}

export function showLocalNotification(title: string, body: string): void {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, icon: 'icons/icon-192.png' });
  } catch {
    // Algunos navegadores exigen usar el ServiceWorkerRegistration; lo ignoramos en silencio.
  }
}
