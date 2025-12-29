import 'fast-text-encoding';
import { Stack } from 'expo-router';
import { View, Text, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import Constants from 'expo-constants';
import { config } from '../config';
import "../global.css";

// Fix: Manually augment react-native types to include className as NativeWind types are missing
declare module "react-native" {
  interface ViewProps {
    className?: string;
  }
  interface TextProps {
    className?: string;
  }
  interface ImageProps {
    className?: string;
  }
  interface ScrollViewProps {
    className?: string;
  }
  interface PressableProps {
    className?: string;
  }
}

const sendLog = (error: any, isFatal: boolean = false, source: string = 'unknown') => {
  try {
    const ip = config.logServerIp;
    if (ip) {
      const logUrl = `http://${ip}:${config.logServerPort}/log`;

      const errorData = {
        source,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : 'No stack',
        isFatal,
        device: Constants.deviceName,
        platform: Constants.platform,
        timestamp: new Date().toISOString()
      };

      console.log('[SENDLOG] Attempting to send to:', logUrl);
      console.log('[SENDLOG] Error data:', JSON.stringify(errorData, null, 2));

      fetch(logUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(errorData, null, 2)
      })
        .then(res => {
          console.log('[SENDLOG] Response status:', res.status);
          return res.text();
        })
        .then(text => console.log('[SENDLOG] Response body:', text))
        .catch(e => console.log('[SENDLOG] Fetch failed:', e.message, e.stack));
    } else {
      console.log('[SENDLOG] No IP configured');
    }
  } catch (e: any) {
    console.log('[SENDLOG] Exception in sendLog:', e.message);
  }
};

// Set up global error handlers immediately
const setupGlobalErrorHandlers = () => {
  // Store original console methods
  const originalError = console.error;
  const originalWarn = console.warn;

  // Override console.error to catch ALL errors
  console.error = (...args) => {
    originalError.apply(console, args);
    // Send all console.error calls to log server
    const errorMessage = args.map(arg =>
      typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
    ).join(' ');
    sendLog(new Error(errorMessage), false, 'console.error');
  };

  // Override console.warn to catch warnings that might indicate errors
  console.warn = (...args) => {
    originalWarn.apply(console, args);
    const warnMessage = args.map(arg =>
      typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
    ).join(' ');
    // Only send if it looks like an error
    if (warnMessage.toLowerCase().includes('error') ||
      warnMessage.toLowerCase().includes('exception') ||
      warnMessage.toLowerCase().includes('failed')) {
      sendLog(new Error(warnMessage), false, 'console.warn');
    }
  };

  // Global error handler for React Native
  const ErrorUtils = (global as any).ErrorUtils;
  if (ErrorUtils && ErrorUtils.setGlobalHandler) {
    const originalHandler = ErrorUtils.getGlobalHandler?.() || (() => { });
    ErrorUtils.setGlobalHandler((error: any, isFatal: boolean) => {
      console.log('[GLOBAL ERROR HANDLER]', error, 'isFatal:', isFatal);
      sendLog(error, isFatal, 'ErrorUtils.setGlobalHandler');

      // Show alert for fatal errors
      if (isFatal) {
        Alert.alert(
          "Fatal Error",
          `Error: ${error instanceof Error ? error.message : String(error)}`,
          [{ text: "OK" }]
        );
      }

      // Call original handler
      originalHandler(error, isFatal);
    });
  }

  // Handle unhandled promise rejections
  const handlePromiseRejection = (event: any) => {
    const reason = event.reason || event;
    console.log('[UNHANDLED PROMISE REJECTION]', reason);
    sendLog(reason, false, 'unhandledRejection');
  };

  // Add global promise rejection handler
  if (typeof global !== 'undefined') {
    (global as any).onunhandledrejection = handlePromiseRejection;
  }
};

// Call immediately
setupGlobalErrorHandlers();

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error?: Error }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('[ERROR BOUNDARY] Error caught:', error, errorInfo);
    sendLog(error, true, 'ErrorBoundary');
  }

  render() {
    if (this.state.hasError) {
      return (
        <View className="flex-1 bg-red-900 items-center justify-center p-6">
          <Text className="text-white text-xl font-bold mb-4">Oops! Something went wrong.</Text>
          <Text className="text-red-200 text-center mb-4 font-bold">
            {this.state.error?.name}: {this.state.error?.message}
          </Text>
          <View className="bg-red-950 p-4 rounded-md w-full mb-6 max-h-60">
            <Text className="text-red-300 text-xs font-mono">
              {this.state.error?.stack || 'No stack trace available'}
            </Text>
          </View>
          <Text className="text-red-300 text-sm text-center">
            Please restart the app or check your connection.
          </Text>
        </View>
      );
    }

    return this.props.children;
  }
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <SafeAreaView className="flex-1 bg-slate-900" edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#0f172a' },
            animation: 'fade'
          }}
        >
          <Stack.Screen name="index" />
        </Stack>
      </SafeAreaView>
    </ErrorBoundary>
  );
}