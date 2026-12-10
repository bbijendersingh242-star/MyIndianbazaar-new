import {Capacitor} from '@capacitor/core';
import {App as CapApp} from '@capacitor/app';
import {StatusBar, Style} from '@capacitor/status-bar';
import {SplashScreen} from '@capacitor/splash-screen';
import {Keyboard} from '@capacitor/keyboard';

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function initCapacitorPlugins(onHardwareBack: () => boolean): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  try {
    await StatusBar.setBackgroundColor({color: '#0F1E3C'});
    await StatusBar.setStyle({style: Style.Dark});
  } catch {
    // Ignore when unsupported
  }

  try {
    await SplashScreen.hide();
  } catch {
    // Ignore when unsupported
  }

  try {
    await Keyboard.setScroll({isDisabled: false});
  } catch {
    // Ignore when unsupported
  }

  const backHandle = await CapApp.addListener('backButton', ({canGoBack}) => {
    const handled = onHardwareBack();
    if (!handled && !canGoBack) {
      void CapApp.exitApp();
    }
  });

  return () => {
    void backHandle.remove();
  };
}
