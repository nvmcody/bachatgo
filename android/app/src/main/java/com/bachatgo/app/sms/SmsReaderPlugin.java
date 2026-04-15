package com.bachatgo.app.sms;

import android.Manifest;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.provider.Telephony;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "SmsReader",
    permissions = {
        @Permission(
            alias = "sms",
            strings = { Manifest.permission.READ_SMS, Manifest.permission.RECEIVE_SMS }
        )
    }
)
public class SmsReaderPlugin extends Plugin {
    @PluginMethod
    public void getPermissionStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("granted", isSmsPermissionGranted());
        result.put("receiveGranted", ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECEIVE_SMS) == PackageManager.PERMISSION_GRANTED);
        call.resolve(result);
    }

    @PluginMethod
    public void requestSmsPermissions(PluginCall call) {
        if (isSmsPermissionGranted()) {
            JSObject result = new JSObject();
            result.put("granted", true);
            call.resolve(result);
            return;
        }

        requestPermissionForAlias("sms", call, "smsPermissionCallback");
    }

    @PermissionCallback
    private void smsPermissionCallback(PluginCall call) {
        JSObject result = new JSObject();
        result.put("granted", getPermissionState("sms") == PermissionState.GRANTED);
        if (getPermissionState("sms") == PermissionState.GRANTED) {
            call.resolve(result);
        } else {
            call.reject("SMS permission denied");
        }
    }

    @PluginMethod
    public void getCapturedMessages(PluginCall call) {
        boolean clearAfterRead = call.getBoolean("clearAfterRead", true);
        JSONArray stored = SmsStore.readMessages(getContext(), clearAfterRead);
        JSArray messages = new JSArray();

        for (int index = 0; index < stored.length(); index += 1) {
            JSONObject item = stored.optJSONObject(index);
            if (item == null) {
                continue;
            }

            JSObject message = new JSObject();
            message.put("id", item.optString("id", ""));
            message.put("address", item.optString("address", ""));
            message.put("body", item.optString("body", ""));
            message.put("date", item.optLong("date", 0));
            messages.put(message);
        }

        JSObject result = new JSObject();
        result.put("messages", messages);
        call.resolve(result);
    }

    @PluginMethod
    public void getInboxMessages(PluginCall call) {
        if (!isSmsPermissionGranted()) {
            call.reject("SMS permission not granted");
            return;
        }

        int limit = call.getInt("limit", 50);
        long since = call.getLong("since", 0L);
        boolean unreadOnly = call.getBoolean("unreadOnly", false);

        JSArray messages = new JSArray();
        String[] projection = {
            Telephony.Sms._ID,
            Telephony.Sms.ADDRESS,
            Telephony.Sms.BODY,
            Telephony.Sms.DATE,
            Telephony.Sms.READ
        };
        String selection = buildSelection(since, unreadOnly);
        String[] selectionArgs = buildSelectionArgs(since, unreadOnly);

        try (Cursor cursor = getContext().getContentResolver().query(
            Telephony.Sms.Inbox.CONTENT_URI,
            projection,
            selection,
            selectionArgs,
            Telephony.Sms.DATE + " DESC"
        )) {
            if (cursor == null) {
                JSObject result = new JSObject();
                result.put("messages", messages);
                call.resolve(result);
                return;
            }

            int count = 0;
            while (cursor.moveToNext() && count < limit) {
                JSObject message = new JSObject();
                message.put("id", cursor.getString(cursor.getColumnIndexOrThrow(Telephony.Sms._ID)));
                message.put("address", cursor.getString(cursor.getColumnIndexOrThrow(Telephony.Sms.ADDRESS)));
                message.put("body", cursor.getString(cursor.getColumnIndexOrThrow(Telephony.Sms.BODY)));
                message.put("date", cursor.getLong(cursor.getColumnIndexOrThrow(Telephony.Sms.DATE)));
                message.put("read", cursor.getInt(cursor.getColumnIndexOrThrow(Telephony.Sms.READ)) == 1);
                messages.put(message);
                count += 1;
            }
        } catch (Exception error) {
            call.reject("Could not read SMS inbox: " + error.getMessage());
            return;
        }

        JSObject result = new JSObject();
        result.put("messages", messages);
        call.resolve(result);
    }

    private boolean isSmsPermissionGranted() {
        return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.READ_SMS) == PackageManager.PERMISSION_GRANTED;
    }

    private String buildSelection(long since, boolean unreadOnly) {
        if (since > 0 && unreadOnly) {
            return Telephony.Sms.DATE + " > ? AND " + Telephony.Sms.READ + " = 0";
        }
        if (since > 0) {
            return Telephony.Sms.DATE + " > ?";
        }
        if (unreadOnly) {
            return Telephony.Sms.READ + " = 0";
        }
        return null;
    }

    private String[] buildSelectionArgs(long since, boolean unreadOnly) {
        if (since > 0 && unreadOnly) {
            return new String[] { String.valueOf(since) };
        }
        if (since > 0) {
            return new String[] { String.valueOf(since) };
        }
        return null;
    }
}
