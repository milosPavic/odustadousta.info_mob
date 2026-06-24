import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import * as ScreenOrientation from "expo-screen-orientation";
import { WebView } from "react-native-webview";

const HOME_URL = "https://www.odustadousta.info/";
const ALLOWED_HOSTS = new Set(["www.odustadousta.info", "odustadousta.info"]);
const ANDROID_FULL_SENSOR = 10;

const getOrientation = (width, height) => (width > height ? "landscape" : "portrait");

const buildOrientationScript = (width, height) => {
  const orientation = getOrientation(width, height);
  const payload = JSON.stringify({ orientation, width, height });

  return `
    (function () {
      var payload = ${payload};
      window.odUstaDoUstaApp = Object.assign({}, window.odUstaDoUstaApp, payload);
      window.dispatchEvent(new Event("resize"));
      window.dispatchEvent(new CustomEvent("odustadousta:orientation", { detail: payload }));
    })();
    true;
  `;
};

export default function App() {
  const webViewRef = useRef(null);
  const canGoBackRef = useRef(false);
  const { width, height } = useWindowDimensions();
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const applyOrientationLock = async () => {
      if (Platform.OS === "android") {
        await ScreenOrientation.lockPlatformAsync({
          screenOrientationConstantAndroid: ANDROID_FULL_SENSOR,
        });
        return;
      }

      if (Platform.OS === "ios") {
        await ScreenOrientation.lockPlatformAsync({
          screenOrientationArrayIOS: [
            ScreenOrientation.Orientation.PORTRAIT_UP,
            ScreenOrientation.Orientation.LANDSCAPE_LEFT,
            ScreenOrientation.Orientation.LANDSCAPE_RIGHT,
          ],
        });
        return;
      }

      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.DEFAULT);
    };

    applyOrientationLock().catch((error) => {
      console.warn("Unable to set screen orientation:", error);
    });
  }, []);

  useEffect(() => {
    if (Platform.OS !== "android") {
      return undefined;
    }

    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canGoBackRef.current && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }

      return false;
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    webViewRef.current?.injectJavaScript(buildOrientationScript(width, height));
  }, [height, width]);

  const handleNavigationStateChange = useCallback((navState) => {
    canGoBackRef.current = navState.canGoBack;
  }, []);

  const handleReload = useCallback(() => {
    setHasError(false);
    setIsLoading(true);
    webViewRef.current?.reload();
  }, []);

  const handleShouldStartLoad = useCallback((request) => {
    if (request.isTopFrame === false) {
      return true;
    }

    try {
      const url = new URL(request.url);

      if (url.protocol === "tel:" || url.protocol === "mailto:") {
        Linking.openURL(request.url);
        return false;
      }

      if (url.protocol === "http:" || url.protocol === "https:") {
        if (ALLOWED_HOSTS.has(url.hostname)) {
          return true;
        }

        Linking.openURL(request.url);
        return false;
      }
    } catch {
      return true;
    }

    return true;
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <ExpoStatusBar style="dark" backgroundColor="#ffffff" />

        <WebView
          ref={webViewRef}
          source={{ uri: HOME_URL }}
          style={styles.webView}
          injectedJavaScriptBeforeContentLoaded={buildOrientationScript(width, height)}
          onLoadStart={() => {
            setIsLoading(true);
            setHasError(false);
          }}
          onLoadEnd={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
          onHttpError={(event) => {
            if (event.nativeEvent.statusCode >= 400) {
              setHasError(true);
            }
          }}
          onNavigationStateChange={handleNavigationStateChange}
          onShouldStartLoadWithRequest={handleShouldStartLoad}
          allowsBackForwardNavigationGestures
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          pullToRefreshEnabled
          startInLoadingState
        />

        {isLoading && (
          <View style={styles.loadingOverlay} pointerEvents="none">
            <ActivityIndicator size="large" color="#0f766e" />
          </View>
        )}

        {hasError && (
          <View style={styles.errorOverlay}>
            <Text style={styles.errorTitle}>Nema veze sa sajtom</Text>
            <Text style={styles.errorText}>Proverite internet konekciju i pokušajte ponovo.</Text>
            <Pressable style={styles.retryButton} onPress={handleReload}>
              <Text style={styles.retryButtonText}>Pokušaj ponovo</Text>
            </Pressable>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  webView: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.72)",
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    backgroundColor: "#ffffff",
  },
  errorTitle: {
    color: "#111827",
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 28,
    marginBottom: 8,
    textAlign: "center",
  },
  errorText: {
    color: "#4b5563",
    fontSize: 16,
    lineHeight: 23,
    marginBottom: 22,
    textAlign: "center",
  },
  retryButton: {
    alignItems: "center",
    backgroundColor: "#0f766e",
    borderRadius: 6,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  retryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
});
