import React from 'react';
import { ClickableCharacter } from '../components/dashboard/ClickableCharacter';

export const splitIntoClickableCharacters = (
  text: string,
  onCharacterPress: (character: string) => void,
  style?: any
): React.ReactNode[] => {
  return text.split('').map((char, index) => {
    // Check if character is a Japanese character (hiragana, katakana, kanji)
    const isJapaneseChar = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(char);

    if (isJapaneseChar) {
      return React.createElement(ClickableCharacter, {
        key: index,
        character: char,
        onCharacterPress,
        style,
      });
    } else {
      // Return regular text for non-Japanese characters
      return React.createElement('span', { key: index }, char);
    }
  });
};

export const renderClickableText = (
  text: string,
  onCharacterPress: (character: string) => void,
  TextComponent: any,
  textStyle?: any,
  characterStyle?: any
): React.ReactElement => {
  const characters = text.split('').map((char, index) => {
    const isJapaneseChar = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(char);

    if (isJapaneseChar) {
      return React.createElement(ClickableCharacter, {
        key: index,
        character: char,
        onCharacterPress,
        style: characterStyle,
      });
    } else {
      return char;
    }
  });

  return React.createElement(TextComponent, { style: textStyle }, ...characters);
};