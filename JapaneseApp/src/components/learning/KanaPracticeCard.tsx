import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { KanaItem } from '../../data/kanaData';
import { createShadowStyle } from '../../utils/platformStyles';

interface KanaPracticeCardProps {
  item: KanaItem;
  onAnswer: (correct: boolean) => void;
  showAnswer: boolean;
}

export const KanaPracticeCard: React.FC<KanaPracticeCardProps> = ({
  item,
  onAnswer,
  showAnswer,
}) => {
  const { colors } = useTheme();
  const [textInput, setTextInput] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const handleTextSubmit = () => {
    if (showAnswer || hasSubmitted) return;

    setHasSubmitted(true);
    const correct = textInput.toLowerCase().trim() === item.romaji.toLowerCase().trim();
    setTimeout(() => {
      onAnswer(correct);
      setTextInput('');
      setHasSubmitted(false);
    }, 1500);
  };

  const checkAnswer = (): 'correct' | 'incorrect' | 'none' => {
    if (!hasSubmitted) return 'none';
    return textInput.toLowerCase().trim() === item.romaji.toLowerCase().trim() ? 'correct' : 'incorrect';
  };

  const generateMultipleChoice = (): string[] => {
    const allRomaji = [
      'a', 'i', 'u', 'e', 'o', 'ka', 'ki', 'ku', 'ke', 'ko',
      'sa', 'shi', 'su', 'se', 'so', 'ta', 'chi', 'tsu', 'te', 'to',
      'na', 'ni', 'nu', 'ne', 'no', 'ha', 'hi', 'fu', 'he', 'ho',
      'ma', 'mi', 'mu', 'me', 'mo', 'ya', 'yu', 'yo',
      'ra', 'ri', 'ru', 're', 'ro', 'wa', 'wo', 'n'
    ];

    const options = [item.romaji];
    const wrongAnswers = allRomaji.filter(r => r !== item.romaji);

    while (options.length < 4 && wrongAnswers.length > 0) {
      const randomIndex = Math.floor(Math.random() * wrongAnswers.length);
      options.push(wrongAnswers[randomIndex]);
      wrongAnswers.splice(randomIndex, 1);
    }

    return options.sort(() => Math.random() - 0.5);
  };

  const options = generateMultipleChoice();
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [useInput, setUseInput] = useState(false);

  const handleAnswerSelect = (answer: string) => {
    if (showAnswer || selectedAnswer) return;

    setSelectedAnswer(answer);
    const correct = answer === item.romaji;
    setTimeout(() => {
      onAnswer(correct);
      setSelectedAnswer(null);
    }, 1000);
  };

  const getButtonStyle = (option: string) => {
    if (!showAnswer && !selectedAnswer) {
      return [styles.optionButton, { borderColor: colors.border }];
    }

    const isCorrect = option === item.romaji;
    const isSelected = option === selectedAnswer;

    if (isCorrect) {
      return [
        styles.optionButton,
        { backgroundColor: colors.success + '20', borderColor: colors.success }
      ];
    }

    if (isSelected && !isCorrect) {
      return [
        styles.optionButton,
        { backgroundColor: colors.error + '20', borderColor: colors.error }
      ];
    }

    return [styles.optionButton, { borderColor: colors.border }];
  };

  const getButtonTextStyle = (option: string) => {
    if (!showAnswer && !selectedAnswer) {
      return [styles.optionText, { color: colors.text }];
    }

    const isCorrect = option === item.romaji;
    const isSelected = option === selectedAnswer;

    if (isCorrect) {
      return [styles.optionText, { color: colors.success }];
    }

    if (isSelected && !isCorrect) {
      return [styles.optionText, { color: colors.error }];
    }

    return [styles.optionText, { color: colors.textSecondary }];
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <View style={styles.characterContainer}>
        <Text style={[styles.character, { color: colors.text }]}>
          {item.character}
        </Text>
        <Text style={[styles.type, { color: colors.textSecondary }]}>
          {item.type}
        </Text>
      </View>

      <Text style={[styles.question, { color: colors.text }]}>
        How do you read this character?
      </Text>

      <View style={styles.modeToggleContainer}>
        <TouchableOpacity
          style={[
            styles.modeToggleButton,
            { borderColor: colors.border },
            !useInput && { backgroundColor: colors.primary }
          ]}
          onPress={() => setUseInput(false)}
        >
          <Text style={[
            styles.modeToggleText,
            { color: !useInput ? '#ffffff' : colors.text }
          ]}>
            Multiple Choice
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.modeToggleButton,
            { borderColor: colors.border },
            useInput && { backgroundColor: colors.primary }
          ]}
          onPress={() => setUseInput(true)}
        >
          <Text style={[
            styles.modeToggleText,
            { color: useInput ? '#ffffff' : colors.text }
          ]}>
            Type Answer
          </Text>
        </TouchableOpacity>
      </View>

      {useInput ? (
        <View style={styles.inputContainer}>
          <TextInput
            style={[
              styles.textInput,
              {
                borderColor: colors.border,
                backgroundColor: colors.background,
                color: colors.text,
              },
              checkAnswer() === 'correct' && { borderColor: colors.success, backgroundColor: colors.success + '10' },
              checkAnswer() === 'incorrect' && { borderColor: colors.error, backgroundColor: colors.error + '10' },
            ]}
            value={textInput}
            onChangeText={setTextInput}
            placeholder="Type the romaji..."
            placeholderTextColor={colors.textSecondary}
            onSubmitEditing={handleTextSubmit}
            editable={!showAnswer && !hasSubmitted}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity
            style={[
              styles.submitButton,
              { backgroundColor: colors.primary },
              (!textInput.trim() || hasSubmitted) && { backgroundColor: colors.textSecondary }
            ]}
            onPress={handleTextSubmit}
            disabled={!textInput.trim() || hasSubmitted}
          >
            <Text style={styles.submitButtonText}>Submit</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.optionsContainer}>
          {options.map((option, index) => (
            <TouchableOpacity
              key={index}
              style={getButtonStyle(option)}
              onPress={() => handleAnswerSelect(option)}
              disabled={showAnswer || selectedAnswer !== null}
            >
              <Text style={getButtonTextStyle(option)}>
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {showAnswer && (
        <View style={styles.answerContainer}>
          <Text style={[styles.answerLabel, { color: colors.textSecondary }]}>
            Correct Answer:
          </Text>
          <Text style={[styles.answerText, { color: colors.success }]}>
            {item.romaji}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginHorizontal: 20,
    ...createShadowStyle({}),
  },
  characterContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  character: {
    fontSize: 80,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  type: {
    fontSize: 14,
    textTransform: 'capitalize',
  },
  question: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '500',
  },
  modeToggleContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    borderRadius: 8,
    overflow: 'hidden',
  },
  modeToggleButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderWidth: 1,
    alignItems: 'center',
  },
  modeToggleText: {
    fontSize: 14,
    fontWeight: '500',
  },
  inputContainer: {
    width: '100%',
    gap: 15,
  },
  textInput: {
    borderWidth: 2,
    borderRadius: 8,
    padding: 15,
    fontSize: 18,
    textAlign: 'center',
    fontWeight: '500',
  },
  submitButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  optionsContainer: {
    width: '100%',
    gap: 12,
  },
  optionButton: {
    padding: 15,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  answerContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  answerLabel: {
    fontSize: 14,
    marginBottom: 5,
  },
  answerText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
});