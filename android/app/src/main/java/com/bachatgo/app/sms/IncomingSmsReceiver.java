package com.bachatgo.app.sms;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.telephony.SmsMessage;

public class IncomingSmsReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !"android.provider.Telephony.SMS_RECEIVED".equals(intent.getAction())) {
            return;
        }

        Bundle bundle = intent.getExtras();
        if (bundle == null) {
            return;
        }

        Object[] pdus = (Object[]) bundle.get("pdus");
        String format = bundle.getString("format");

        if (pdus == null || pdus.length == 0) {
            return;
        }

        StringBuilder combinedBody = new StringBuilder();
        String sender = "";
        long timestamp = System.currentTimeMillis();

        for (Object pdu : pdus) {
            SmsMessage message = SmsMessage.createFromPdu((byte[]) pdu, format);
            if (message == null) {
                continue;
            }

            sender = message.getDisplayOriginatingAddress();
            timestamp = message.getTimestampMillis();
            combinedBody.append(message.getDisplayMessageBody());
        }

        if (combinedBody.length() == 0) {
            return;
        }

        SmsStore.appendMessage(context, sender == null ? "" : sender, combinedBody.toString(), timestamp);
    }
}
