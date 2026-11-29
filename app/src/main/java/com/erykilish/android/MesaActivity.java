package com.erykilish.android;

import org.godotengine.godot.GodotActivity;

/** The native renderer lives in a separate process, within the same APK. */
public final class MesaActivity extends GodotActivity {
    @Override public void onBackPressed() {
        finish();
    }
}
