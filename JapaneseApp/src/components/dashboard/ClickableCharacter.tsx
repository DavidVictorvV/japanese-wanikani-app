import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface ClickableCharacterProps {
  character: string;
  onCharacterPress: (character: string) => void;
  style?: any;
  disabled?: boolean;
}

export const ClickableCharacter: React.FC<ClickableCharacterProps> = ({
  character,
  onCharacterPress,
  style,
  disabled = false,
}) => {
  const { colors } = useTheme();

  const handlePress = () => {
    if (!disabled) {
      onCharacterPress(character);
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled}
      activeOpacity={disabled ? 1 : 0.7}
      style={[
        styles.characterContainer,
        {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
        },
        style
      ]}
    >
      <Text style={[
        {
          color: style?.color || colors.text,
          fontFamily: style?.fontFamily || 'System',
          fontSize: style?.fontSize,
          fontWeight: style?.fontWeight
        },
        style
      ]}>
        {character}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  characterContainer: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 2,
    paddingVertical: 1,
    marginHorizontal: 1,
  },
  character: {
    // fontSize and fontWeight will be inherited from style prop
  },
});