package app.vercel.sistema8semanas;

import android.app.Activity;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.*;
import android.support.customtabs.ICustomTabsCallback;
import android.support.customtabs.ICustomTabsService;
import android.widget.Toast;

public final class MainActivity extends Activity implements ServiceConnection {
    private static final Uri SITE = Uri.parse("https://sistema-8-semanas.vercel.app/");
    private static final String SERVICE = "android.support.customtabs.action.CustomTabsService";
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean bound, launched, away;
    private String browser;

    private final ICustomTabsCallback.Stub session = new ICustomTabsCallback.Stub() {
        public void onNavigationEvent(int event, Bundle extras) {}
        public void extraCallback(String name, Bundle extras) {}
        public void onMessageChannelReady(Bundle extras) {}
        public void onPostMessage(String message, Bundle extras) {}
        public void onRelationshipValidationResult(int relation, Uri origin, boolean ok, Bundle extras) {}
        public Bundle extraCallbackWithResult(String name, Bundle extras) { return null; }
        public void onActivityResized(int height, int width, Bundle extras) {}
        public void onWarmupCompleted(Bundle extras) {}
        public void onActivityLayout(int left,int top,int right,int bottom,int state,Bundle extras) {}
        public void onMinimized(Bundle extras) {}
        public void onUnminimized(Bundle extras) {}
    };

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        PackageManager pm = getPackageManager();
        ResolveInfo preferred = pm.resolveActivity(new Intent(Intent.ACTION_VIEW, SITE),
                PackageManager.MATCH_DEFAULT_ONLY);
        if (preferred != null) browser = preferred.activityInfo.packageName;
        if (browser == null || pm.resolveService(new Intent(SERVICE).setPackage(browser),0)==null)
            browser = "com.android.chrome";
        try {
            bound = bindService(new Intent(SERVICE).setPackage(browser), this, BIND_AUTO_CREATE);
        } catch (SecurityException ignored) {}
        if (!bound) launch(false);
        else handler.postDelayed(new Runnable() { public void run() { launch(false); } }, 3000);
    }

    @Override public void onServiceConnected(ComponentName name, IBinder binder) {
        if (launched || isFinishing()) return;
        try {
            ICustomTabsService service = ICustomTabsService.Stub.asInterface(binder);
            service.warmup(0);
            launch(service.newSession(session));
        } catch (RemoteException | RuntimeException failure) { launch(false); }
    }
    @Override public void onServiceDisconnected(ComponentName name) { launch(false); }

    private void launch(boolean trusted) {
        if (launched || isFinishing() || isDestroyed()) return;
        handler.removeCallbacksAndMessages(null);
        launched = true;
        if (trusted) {
            Bundle args = new Bundle();
            args.putBinder("android.support.customtabs.extra.SESSION", session);
            args.putBoolean("android.support.customtabs.extra.LAUNCH_AS_TRUSTED_WEB_ACTIVITY", true);
            args.putInt("android.support.customtabs.extra.TOOLBAR_COLOR", 0xff05070f);
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, SITE).setPackage(browser).putExtras(args));
                return;
            } catch (ActivityNotFoundException | SecurityException ignored) {}
        }
        try { startActivity(new Intent(Intent.ACTION_VIEW, SITE)); }
        catch (ActivityNotFoundException | SecurityException error) {
            Toast.makeText(this,"Instale ou ative um navegador para abrir o treino.",Toast.LENGTH_LONG).show();
        }
        finish();
    }
    @Override protected void onStop() { if (launched) away=true; super.onStop(); }
    @Override protected void onResume() { super.onResume(); if (away) finish(); }
    @Override protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (bound) unbindService(this);
        super.onDestroy();
    }
}
