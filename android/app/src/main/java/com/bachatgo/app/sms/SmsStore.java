package com.bachatgo.app.sms;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class SmsStore {
    private static final String PREFS_NAME = "bachatgo_sms_store";
    private static final String KEY_MESSAGES = "captured_messages";
    private static final int MAX_MESSAGES = 100;

    private SmsStore() {}

    public static synchronized void appendMessage(Context context, String address, String body, long dateMillis) {
        SharedPreferences preferences = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        JSONArray messages = getStoredMessages(preferences);

        JSONObject item = new JSONObject();
        try {
            item.put("id", address + ":" + dateMillis + ":" + body.hashCode());
            item.put("address", address);
            item.put("body", body);
            item.put("date", dateMillis);
        } catch (JSONException ignored) {
            return;
        }

        JSONArray updated = new JSONArray();
        updated.put(item);

        int retained = 0;
        for (int index = 0; index < messages.length() && retained < MAX_MESSAGES - 1; index += 1) {
            JSONObject existing = messages.optJSONObject(index);
            if (existing == null) {
                continue;
            }

            String existingId = existing.optString("id", "");
            if (existingId.equals(item.optString("id", ""))) {
                continue;
            }

            updated.put(existing);
            retained += 1;
        }

        preferences.edit().putString(KEY_MESSAGES, updated.toString()).apply();
    }

    public static synchronized JSONArray readMessages(Context context, boolean clearAfterRead) {
        SharedPreferences preferences = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        JSONArray messages = getStoredMessages(preferences);

        if (clearAfterRead) {
          preferences.edit().remove(KEY_MESSAGES).apply();
        }

        return messages;
    }

    private static JSONArray getStoredMessages(SharedPreferences preferences) {
        String stored = preferences.getString(KEY_MESSAGES, "[]");
        try {
            return new JSONArray(stored);
        } catch (JSONException ignored) {
            return new JSONArray();
        }
    }
}
