package expo.modules.notificationcapture

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

object CaptureQueueStore {
  private const val PREFS_NAME = "zenny_capture_queue_prefs"
  private const val KEY_QUEUE = "pending_captures_queue"

  private fun getPrefs(context: Context): SharedPreferences {
    return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
  }

  @Synchronized
  fun enqueue(
    context: Context,
    source: String,
    sender: String,
    title: String?,
    body: String,
    receivedAt: Long
  ) {
    val prefs = getPrefs(context)
    val rawQueue = prefs.getString(KEY_QUEUE, "[]") ?: "[]"
    val jsonArray = try {
      JSONArray(rawQueue)
    } catch (e: Exception) {
      JSONArray()
    }

    val item = JSONObject().apply {
      put("id", UUID.randomUUID().toString())
      put("source", source)
      put("sender", sender)
      put("title", title ?: "")
      put("body", body)
      put("receivedAt", receivedAt)
    }

    jsonArray.put(item)
    prefs.edit().putString(KEY_QUEUE, jsonArray.toString()).apply()
  }

  @Synchronized
  fun drain(context: Context): List<Map<String, Any?>> {
    val prefs = getPrefs(context)
    val rawQueue = prefs.getString(KEY_QUEUE, "[]") ?: "[]"
    val result = mutableListOf<Map<String, Any?>>()

    try {
      val jsonArray = JSONArray(rawQueue)
      for (i in 0 until jsonArray.length()) {
        val obj = jsonArray.getJSONObject(i)
        val map = mutableMapOf<String, Any?>()
        map["id"] = obj.optString("id")
        map["source"] = obj.optString("source")
        map["sender"] = obj.optString("sender")
        map["title"] = obj.optString("title")
        map["body"] = obj.optString("body")
        map["receivedAt"] = obj.optLong("receivedAt")
        result.add(map)
      }
    } catch (e: Exception) {
      e.printStackTrace()
    }

    // Clear queue after draining
    prefs.edit().putString(KEY_QUEUE, "[]").apply()
    return result
  }
}
