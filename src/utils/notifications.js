export async function requestNotificationPermission() {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  const perm = await Notification.requestPermission()
  return perm === 'granted'
}

export function scheduleReminderNotification(title, body, dateTime) {
  const msUntil = new Date(dateTime).getTime() - Date.now()
  if (msUntil <= 0) return
  setTimeout(() => {
    if (Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/logo.png', badge: '/logo.png' })
    }
  }, Math.min(msUntil, 2147483647)) // max 32-bit int
}

export function showNotification(title, body) {
  if (Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/logo.png' })
  }
}
