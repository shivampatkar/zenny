package expo.modules.notificationcapture

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class NotificationCaptureModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NotificationCapture")

    Function("getPermissionStatus") {
      val context = appContext.reactContext ?: return@Function mapOf(
        "hasSmsPermission" to false,
        "hasNotificationListenerPermission" to false,
        "isIgnoringBatteryOptimizations" to false
      )

      val smsGranted = ContextCompat.checkSelfPermission(context, Manifest.permission.RECEIVE_SMS) == PackageManager.PERMISSION_GRANTED
      val notifGranted = NotificationManagerCompat.getEnabledListenerPackages(context).contains(context.packageName)

      val powerManager = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
      val isIgnoringBattery = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && powerManager != null) {
        powerManager.isIgnoringBatteryOptimizations(context.packageName)
      } else {
        true
      }

      mapOf(
        "hasSmsPermission" to smsGranted,
        "hasNotificationListenerPermission" to notifGranted,
        "isIgnoringBatteryOptimizations" to isIgnoringBattery
      )
    }

    Function("openNotificationListenerSettings") {
      val context = appContext.reactContext ?: return@Function false
      try {
        val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        true
      } catch (e: Exception) {
        false
      }
    }

    Function("requestIgnoreBatteryOptimizations") {
      val context = appContext.reactContext ?: return@Function false
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
          val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
            data = Uri.parse("package:${context.packageName}")
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
          context.startActivity(intent)
          true
        } else {
          false
        }
      } catch (e: Exception) {
        false
      }
    }

    Function("drainQueue") {
      val context = appContext.reactContext ?: return@Function emptyList<Map<String, Any?>>()
      CaptureQueueStore.drain(context)
    }
  }
}
