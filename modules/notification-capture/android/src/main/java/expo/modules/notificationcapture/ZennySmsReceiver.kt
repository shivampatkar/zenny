package expo.modules.notificationcapture

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import java.util.regex.Pattern

class ZennySmsReceiver : BroadcastReceiver() {

  companion object {
    // Regex matching standard Indian bank sender IDs for Kotak (e.g. AX-KOTAKB-S, VM-KOTAKB, etc.)
    private val KOTAK_SMS_PATTERN = Pattern.compile("^[A-Z]{2}-KOTAKB(-[A-Z])?$", Pattern.CASE_INSENSITIVE)
  }

  override fun onReceive(context: Context?, intent: Intent?) {
    if (context == null || intent == null) return
    if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return

    val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent) ?: return
    if (messages.isEmpty()) return

    val sender = messages[0].displayOriginatingAddress ?: ""
    val isKotak = KOTAK_SMS_PATTERN.matcher(sender.trim()).matches() || sender.uppercase().contains("KOTAKB")

    // Filter strictly for Kotak Bank SMS
    if (!isKotak) return

    val bodyBuilder = StringBuilder()
    for (sms in messages) {
      bodyBuilder.append(sms.displayMessageBody ?: "")
    }
    val fullBody = bodyBuilder.toString().trim()
    if (fullBody.isEmpty()) return

    // Enqueue to native persistence queue (< 3ms write)
    CaptureQueueStore.enqueue(
      context = context.applicationContext,
      source = "sms",
      sender = sender,
      title = null,
      body = fullBody,
      receivedAt = System.currentTimeMillis()
    )
  }
}
