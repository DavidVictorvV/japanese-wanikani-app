import { Platform } from 'react-native';

export const createShadowStyle = (options: {
  shadowColor?: string;
  shadowOffset?: { width: number; height: number };
  shadowOpacity?: number;
  shadowRadius?: number;
  elevation?: number;
}) => {
  const {
    shadowColor = '#000',
    shadowOffset = { width: 0, height: 2 },
    shadowOpacity = 0.1,
    shadowRadius = 3.84,
    elevation = 3,
  } = options;

  if (Platform.OS === 'web') {
    return {
      boxShadow: `${shadowOffset.width}px ${shadowOffset.height}px ${shadowRadius}px rgba(0,0,0,${shadowOpacity})`,
    };
  }

  return {
    shadowColor,
    shadowOffset,
    shadowOpacity,
    shadowRadius,
    elevation,
  };
};

// Suppress React Native Web warnings in development
if (Platform.OS === 'web' && __DEV__) {
  const originalWarn = console.warn;
  console.warn = (message: any, ...args: any[]) => {
    if (
      typeof message === 'string' && (
        message.includes('props.pointerEvents is deprecated') ||
        message.includes('shadow*') ||
        message.includes('style props are deprecated')
      )
    ) {
      return; // Suppress these warnings
    }
    originalWarn(message, ...args);
  };
}