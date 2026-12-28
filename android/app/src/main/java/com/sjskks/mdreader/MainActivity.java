package com.sjskks.mdreader;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  private View rootContent;

  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);

    WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    rootContent = findViewById(android.R.id.content);

    applySystemBarStyle("#ffffff", false);

    if (rootContent != null) {
      ViewCompat.setOnApplyWindowInsetsListener(rootContent, (v, windowInsets) -> {
        Insets bars = windowInsets.getInsets(
            WindowInsetsCompat.Type.systemBars()
                | WindowInsetsCompat.Type.displayCutout()
                | WindowInsetsCompat.Type.ime()
        );
        v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
        return WindowInsetsCompat.CONSUMED;
      });
      ViewCompat.requestApplyInsets(rootContent);
    }

    if (this.bridge != null && this.bridge.getWebView() != null) {
      this.bridge.getWebView().addJavascriptInterface(new SystemBarBridge(), "AndroidSystemBars");
    }
  }

  private void applySystemBarStyle(String bgHex, boolean isDark) {
    int color;
    try {
      color = Color.parseColor(bgHex);
    } catch (Exception ignored) {
      color = isDark ? Color.parseColor("#131820") : Color.WHITE;
    }

    getWindow().setStatusBarColor(color);
    getWindow().setNavigationBarColor(color);
    if (rootContent != null) {
      rootContent.setBackgroundColor(color);
    }

    WindowInsetsControllerCompat controller =
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
    if (controller != null) {
      controller.setAppearanceLightStatusBars(!isDark);
      controller.setAppearanceLightNavigationBars(!isDark);
    }
  }

  private class SystemBarBridge {
    @JavascriptInterface
    public void setAppearance(String bgHex, boolean isDark) {
      runOnUiThread(() -> applySystemBarStyle(bgHex, isDark));
    }
  }
}
