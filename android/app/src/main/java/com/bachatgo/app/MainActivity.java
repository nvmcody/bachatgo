package com.bachatgo.app;

import com.getcapacitor.BridgeActivity;
import com.bachatgo.app.sms.SmsReaderPlugin;
import android.os.Bundle;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SmsReaderPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
