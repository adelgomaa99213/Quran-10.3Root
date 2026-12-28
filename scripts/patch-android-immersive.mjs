// يعمل تلقائياً بعد `cap sync` (خطّاف capacitor:sync:after في package.json).
// يضيف إضافة Immersive الصغيرة إلى مشروع أندرويد المولَّد: تخفي أشرطة النظام وتسمح للمحتوى
// بالامتداد خلف نوتش الكاميرا عند تفعيل ملء الشاشة، وتعيد كل شيء عند إيقافه.
import fs from 'node:fs/promises';
import path from 'node:path';

const platform = process.env.CAPACITOR_PLATFORM_NAME;
if (platform && platform !== 'android') process.exit(0);
const { appId } = JSON.parse(await fs.readFile('capacitor.config.json', 'utf8'));
const dir = path.join('android/app/src/main/java', ...appId.split('.'));
const mainFile = path.join(dir, 'MainActivity.java');
let main;
try { main = await fs.readFile(mainFile, 'utf8'); }
catch { console.log('patch-android-immersive: لا يوجد مشروع أندرويد بعد؛ تم التخطي.'); process.exit(0); }

const plugin = `package ${appId};

import android.os.Build;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Immersive")
public class ImmersivePlugin extends Plugin {

    @PluginMethod
    public void set(final PluginCall call) {
        final boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        getActivity().runOnUiThread(() -> {
            try {
                Window window = getActivity().getWindow();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    WindowManager.LayoutParams attrs = window.getAttributes();
                    attrs.layoutInDisplayCutoutMode = enabled
                        ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
                        : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT;
                    window.setAttributes(attrs);
                }
                WindowCompat.setDecorFitsSystemWindows(window, !enabled);
                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
                if (enabled) {
                    controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                    controller.hide(WindowInsetsCompat.Type.systemBars());
                } else {
                    controller.show(WindowInsetsCompat.Type.systemBars());
                }
                JSObject result = new JSObject();
                result.put("enabled", enabled);
                call.resolve(result);
            } catch (Exception e) {
                call.reject("Immersive mode failed", e);
            }
        });
    }
}
`;
const activity = `package ${appId};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ImmersivePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;
await fs.writeFile(path.join(dir, 'ImmersivePlugin.java'), plugin);
if (main.includes('ImmersivePlugin')) console.log('patch-android-immersive: MainActivity مُجهّز مسبقاً.');
else if (/class MainActivity extends BridgeActivity\s*\{\s*\}/.test(main)) { await fs.writeFile(mainFile, activity); console.log('patch-android-immersive: تمت إضافة Immersive إلى MainActivity.'); }
else { console.error('patch-android-immersive: MainActivity معدّل يدوياً؛ أضف registerPlugin(ImmersivePlugin.class) قبل super.onCreate.'); process.exit(1); }
