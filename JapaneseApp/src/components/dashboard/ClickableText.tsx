import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ClickableCharacter } from './ClickableCharacter';

interface ClickableTextProps {
  text: string;
  onCharacterPress?: (character: string) => void;
  style?: any;
  characterStyle?: any;
  containerStyle?: any;
  currentCharacter?: string;
  allowSameCharacter?: boolean;
}

export const ClickableText: React.FC<ClickableTextProps> = ({
  text,
  onCharacterPress,
  style,
  characterStyle,
  containerStyle,
  currentCharacter,
  allowSameCharacter = false,
}) => {
  if (!onCharacterPress) {
    return <Text style={style}>{text}</Text>;
  }

  const renderCharacters = () => {
    return text.split('').map((char, index) => {
      // Check if character is a Japanese character (hiragana, katakana, kanji)
      const isJapaneseChar = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(char);

      if (isJapaneseChar) {
        const isCurrentCharacter = currentCharacter === char;
        const shouldDisable = isCurrentCharacter && !allowSameCharacter;
        return (
          <ClickableCharacter
            key={index}
            character={char}
            onCharacterPress={onCharacterPress}
            style={[style, characterStyle]}
            disabled={shouldDisable}
          />
        );
      } else {
        // Return regular text for non-Japanese characters
        return (
          <Text key={index} style={style}>
            {char}
          </Text>
        );
      }
    });
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {renderCharacters()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
});