import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { waniKaniService } from '../services/wanikani';
import { useTheme, ThemeMode } from '../context/ThemeContext';
import { ThemedAlert } from '../components/common/ThemedAlert';
import { useThemedAlert } from '../hooks/useThemedAlert';

export const SettingsScreen: React.FC = () => {
  const { colors, themeMode, setThemeMode } = useTheme();
  const { alertState, showAlert, hideAlert } = useThemedAlert();
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    try {
      const userInfo = await waniKaniService.getUserInfo();
      setIsConnected(true);
    } catch (error) {
      setIsConnected(false);
      console.error('WaniKani connection error:', error);
    }
  };

  const testConnection = async () => {
    setIsLoading(true);
    try {
      const userInfo = await waniKaniService.getUserInfo();
      setIsConnected(true);
      showAlert({
        title: 'Success!',
        message: `Connected to WaniKani!\nUsername: ${userInfo.data.username}\nLevel: ${userInfo.data.level}`,
        buttons: [{ text: 'OK' }]
      });
    } catch (error) {
      setIsConnected(false);
      showAlert({
        title: 'Connection Failed',
        message: 'Failed to connect to WaniKani. Please check your internet connection.',
        buttons: [{ text: 'OK' }]
      });
      console.error('WaniKani connection error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getThemeDisplayName = (mode: ThemeMode): string => {
    switch (mode) {
      case 'light': return 'Light';
      case 'dark': return 'Dark';
      case 'system': return 'System';
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>Settings</Text>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.label, { color: colors.text }]}>Theme</Text>
        <View style={styles.themeContainer}>
          {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => (
            <TouchableOpacity
              key={mode}
              style={[
                styles.themeOption,
                { borderColor: colors.border },
                themeMode === mode && { backgroundColor: colors.primary }
              ]}
              onPress={() => setThemeMode(mode)}
            >
              <Text style={[
                styles.themeOptionText,
                { color: themeMode === mode ? '#ffffff' : colors.text }
              ]}>
                {getThemeDisplayName(mode)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.label, { color: colors.text }]}>WaniKani Connection</Text>

        <View style={styles.buttonContainer}>
          {!isConnected ? (
            <TouchableOpacity
              style={[styles.connectButton, { backgroundColor: colors.primary }]}
              onPress={testConnection}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Test Connection</Text>
              )}
            </TouchableOpacity>
          ) : (
            <View style={styles.connectedContainer}>
              <View style={styles.statusIndicator}>
                <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
                <Text style={[styles.statusText, { color: colors.success }]}>Connected to WaniKani</Text>
              </View>
              <TouchableOpacity
                style={[styles.testButton, { backgroundColor: colors.primary }]}
                onPress={testConnection}
              >
                <Text style={styles.buttonText}>Test Connection</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      <ThemedAlert
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        buttons={alertState.buttons}
        onRequestClose={hideAlert}
      />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 30,
    textAlign: 'center',
  },
  section: {
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 15,
  },
  themeContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  themeOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  themeOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  buttonContainer: {
    marginTop: 10,
  },
  connectButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  testButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  connectedContainer: {
    alignItems: 'center',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
  },
});