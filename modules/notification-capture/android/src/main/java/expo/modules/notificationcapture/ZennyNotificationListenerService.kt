package expo.modules.notificationcapture

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

class ZennyNotificationListenerService : NotificationListenerService() {

  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    super.onNotificationPosted(sbn)
    if (sbn == null) return

    val packageName = sbn.packageName ?: return
    val lowerPkg = packageName.lowercase()

    // Filter for Kotak app packages
    val isKotak = lowerPkg == "com.msf.kbank.mobile" ||
      lowerPkg == "com.kotak.bank" ||
      lowerPkg.contains("kotak")

    if (!isKotak) return

    val extras = sbn.notification.extras ?: return
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
    val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString() ?: ""
    val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()

    val body = if (!bigText.isNullOrBlank()) bigText else text
    if (title.isBlank() && body.isBlank()) return

    // Enqueue to native persistence queue (< 3ms write)
    CaptureQueueStore.enqueue(
      context = applicationContext,
      source = "app",
      sender = packageName,
      title = title,
      body = body,
      receivedAt = System.currentTimeMillis()
    )
  }

  override fun onNotificationRemoved(sbn: StatusBarNotification?) {
    super.onNotificationRemoved(sbn)
  }
}
