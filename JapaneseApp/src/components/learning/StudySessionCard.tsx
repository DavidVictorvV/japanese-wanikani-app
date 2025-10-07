import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { StudyItem } from '../../types';
import { createShadowStyle } from '../../utils/platformStyles';

// Romaji to Hiragana conversion map
const romajiToHiragana: { [key: string]: string } = {
  'a': 'あ', 'i': 'い', 'u': 'う', 'e': 'え', 'o': 'お',
  'ka': 'か', 'ki': 'き', 'ku': 'く', 'ke': 'け', 'ko': 'こ',
  'ga': 'が', 'gi': 'ぎ', 'gu': 'ぐ', 'ge': 'げ', 'go': 'ご',
  'sa': 'さ', 'shi': 'し', 'su': 'す', 'se': 'せ', 'so': 'そ',
  'za': 'ざ', 'zi': 'じ', 'ji': 'じ', 'zu': 'ず', 'ze': 'ぜ', 'zo': 'ぞ',
  'ta': 'た', 'chi': 'ち', 'ti': 'ち', 'tsu': 'つ', 'tu': 'つ', 'te': 'て', 'to': 'と',
  'da': 'だ', 'di': 'ぢ', 'du': 'づ', 'de': 'で', 'do': 'ど',
  'na': 'な', 'ni': 'に', 'nu': 'ぬ', 'ne': 'ね', 'no': 'の',
  'ha': 'は', 'hi': 'ひ', 'fu': 'ふ', 'hu': 'ふ', 'he': 'へ', 'ho': 'ほ',
  'ba': 'ば', 'bi': 'び', 'bu': 'ぶ', 'be': 'べ', 'bo': 'ぼ',
  'pa': 'ぱ', 'pi': 'ぴ', 'pu': 'ぷ', 'pe': 'ぺ', 'po': 'ぽ',
  'ma': 'ま', 'mi': 'み', 'mu': 'む', 'me': 'め', 'mo': 'も',
  'ya': 'や', 'yu': 'ゆ', 'yo': 'よ',
  'ra': 'ら', 'ri': 'り', 'ru': 'る', 're': 'れ', 'ro': 'ろ',
  'wa': 'わ', 'wi': 'ゐ', 'we': 'ゑ', 'wo': 'を', 'n': 'ん',
  'kya': 'きゃ', 'kyu': 'きゅ', 'kyo': 'きょ',
  'gya': 'ぎゃ', 'gyu': 'ぎゅ', 'gyo': 'ぎょ',
  'sha': 'しゃ', 'shu': 'しゅ', 'sho': 'しょ',
  'ja': 'じゃ', 'ju': 'じゅ', 'jo': 'じょ',
  'cha': 'ちゃ', 'chu': 'ちゅ', 'cho': 'ちょ',
  'nya': 'にゃ', 'nyu': 'にゅ', 'nyo': 'にょ',
  'hya': 'ひゃ', 'hyu': 'ひゅ', 'hyo': 'ひょ',
  'bya': 'びゃ', 'byu': 'びゅ', 'byo': 'びょ',
  'pya': 'ぴゃ', 'pyu': 'ぴゅ', 'pyo': 'ぴょ',
  'mya': 'みゃ', 'myu': 'みゅ', 'myo': 'みょ',
  'rya': 'りゃ', 'ryu': 'りゅ', 'ryo': 'りょ'
};

function convertRomajiToHiragana(input: string): string {
  let result = '';
  let i = 0;

  while (i < input.length) {
    // Try 3-character combinations first (like 'sha', 'chu')
    let found = false;

    for (let len = 3; len >= 1 && !found; len--) {
      if (i + len <= input.length) {
        const substr = input.substring(i, i + len).toLowerCase();
        if (romajiToHiragana[substr]) {
          result += romajiToHiragana[substr];
          i += len;
          found = true;
        }
      }
    }

    if (!found) {
      result += input[i];
      i++;
    }
  }

  return result;
}

interface StudySessionCardProps {
  item: StudyItem;
  mode: 'meaning' | 'reading';
  onAnswer: (correct: boolean) => void;
  showAnswer: boolean;
  inputMode?: boolean;
}

export const StudySessionCard: React.FC<StudySessionCardProps> = ({
  item,
  mode,
  onAnswer,
  showAnswer,
  inputMode = false,
}) => {
  const { colors } = useTheme();
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [options, setOptions] = useState<string[]>([]);

  const getQuestion = () => {
    if (mode === 'meaning') {
      return `What does "${item.character}" mean?`;
    } else {
      if (item.type === 'radical') {
        return `What is the name of this radical: "${item.character}"?`;
      }
      return `How do you read "${item.character}"?`;
    }
  };

  const getCorrectAnswer = () => {
    try {
      if (mode === 'meaning') {
        return item.meaning?.[0] || '';
      } else {
        // For radicals, reading questions should ask for the name/meaning
        if (item.type === 'radical') {
          return item.meaning?.[0] || ''; // Use meaning for radical "reading"
        }
        const reading = item.reading?.[0] || '';
        console.log('Correct answer:', reading, 'for item:', item.character, 'mode:', mode, 'type:', item.type);
        return reading;
      }
    } catch (error) {
      console.error('Error getting correct answer:', error);
      return '';
    }
  };

  const generateOptions = (): string[] => {
    const correct = getCorrectAnswer();
    if (!correct || correct.trim() === '') {
      return [correct]; // Return just the correct answer if it's empty
    }

    // Better wrong answers based on the mode and character type
    const wrongAnswers = mode === 'meaning'
      ? [
          'water', 'fire', 'mountain', 'person', 'big', 'small', 'good', 'bad',
          'tree', 'hand', 'eye', 'mouth', 'one', 'two', 'three', 'four',
          'cat', 'dog', 'bird', 'fish', 'house', 'car', 'book', 'time'
        ]
      : [
          'ka', 'ki', 'ku', 'ke', 'ko', 'sa', 'shi', 'su', 'se', 'so',
          'ta', 'chi', 'tsu', 'te', 'to', 'na', 'ni', 'nu', 'ne', 'no',
          'ha', 'hi', 'fu', 'he', 'ho', 'ma', 'mi', 'mu', 'me', 'mo'
        ];

    // Normalize all options to lowercase to avoid capitalization differences
    const normalizedCorrect = correct.toLowerCase();
    const normalizedWrongAnswers = wrongAnswers.map(answer => answer.toLowerCase());

    const options = [normalizedCorrect];
    const maxOptions = Math.min(4, normalizedWrongAnswers.length + 1);

    // Add wrong answers that are different from the correct answer
    const validWrongAnswers = normalizedWrongAnswers.filter(answer =>
      answer !== normalizedCorrect && answer.trim() !== '' && answer.length > 0
    );

    while (options.length < maxOptions && validWrongAnswers.length > 0) {
      const randomIndex = Math.floor(Math.random() * validWrongAnswers.length);
      const randomAnswer = validWrongAnswers[randomIndex];

      if (!options.includes(randomAnswer)) {
        options.push(randomAnswer);
      }

      // Remove the used answer to avoid infinite loop
      validWrongAnswers.splice(randomIndex, 1);
    }

    return options.sort(() => Math.random() - 0.5);
  };

  // Generate options once when component mounts or item changes
  React.useEffect(() => {
    const newOptions = generateOptions();
    setOptions(newOptions);
    // Reset states when item changes
    setSelectedAnswer(null);
    setTextInput('');
    setHasSubmitted(false);
    setShowDetails(false);
  }, [item.id, mode]);

  // Auto-switch to input mode if there are no valid multiple choice options
  const shouldUseInputMode = inputMode || (mode === 'reading' && (item.type === 'radical' || !item.reading || item.reading.length === 0 || getCorrectAnswer().trim() === ''));

  const handleAnswerSelect = (answer: string) => {
    if (showAnswer || selectedAnswer) return;

    setSelectedAnswer(answer);
    const correct = answer.toLowerCase() === getCorrectAnswer().toLowerCase();
    // Don't auto-advance, wait for manual continue
  };

  const handleTextSubmit = () => {
    if (showAnswer || hasSubmitted) return;

    setHasSubmitted(true);
    const correct = textInput.toLowerCase().trim() === getCorrectAnswer().toLowerCase().trim();
    // Don't auto-advance, wait for manual continue
  };

  const checkTextAnswer = (): 'correct' | 'incorrect' | 'none' => {
    if (!hasSubmitted) return 'none';
    return textInput.toLowerCase().trim() === getCorrectAnswer().toLowerCase().trim() ? 'correct' : 'incorrect';
  };

  const getButtonStyle = (option: string) => {
    if (!showAnswer && !selectedAnswer) {
      return [styles.optionButton, { borderColor: colors.border }];
    }

    const isCorrect = option.toLowerCase() === getCorrectAnswer().toLowerCase();
    const isSelected = option === selectedAnswer;

    if (isCorrect) {
      return [
        styles.optionButton,
        styles.correctButton,
        { backgroundColor: colors.success + '20', borderColor: colors.success }
      ];
    }

    if (isSelected && !isCorrect) {
      return [
        styles.optionButton,
        styles.wrongButton,
        { backgroundColor: colors.error + '20', borderColor: colors.error }
      ];
    }

    return [styles.optionButton, { borderColor: colors.border }];
  };

  const getButtonTextStyle = (option: string) => {
    if (!showAnswer && !selectedAnswer) {
      return [styles.optionText, { color: colors.text }];
    }

    const isCorrect = option.toLowerCase() === getCorrectAnswer().toLowerCase();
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
        {getQuestion()}
      </Text>

      {shouldUseInputMode ? (
        <View style={styles.inputContainer}>
          <TextInput
            style={[
              styles.textInput,
              {
                borderColor: colors.border,
                backgroundColor: colors.surface,
                color: colors.text,
              },
              checkTextAnswer() === 'correct' && { borderColor: colors.success, backgroundColor: colors.success + '10' },
              checkTextAnswer() === 'incorrect' && { borderColor: colors.error, backgroundColor: colors.error + '10' },
            ]}
            value={textInput}
            onChangeText={(text) => {
              if (mode === 'reading' && item.type !== 'radical') {
                // Auto-convert romaji to hiragana for reading questions
                const converted = convertRomajiToHiragana(text);
                setTextInput(converted);
              } else {
                setTextInput(text);
              }
            }}
            placeholder={`Type the ${mode}...`}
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
          {options.filter(option => option && option.trim() !== '').map((option, index) => (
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

      {(showAnswer || selectedAnswer || hasSubmitted) && (
        <View style={styles.resultContainer}>
          <View style={styles.answerContainer}>
            <Text style={[styles.answerLabel, { color: colors.textSecondary }]}>
              Correct Answer:
            </Text>
            <Text style={[styles.answerText, { color: colors.success, fontFamily: 'System' }]}>
              {getCorrectAnswer()}
            </Text>
          </View>

          {item.meaning_mnemonic && showDetails && (
            <View style={styles.mnemonicContainer}>
              <Text style={[styles.mnemonicLabel, { color: colors.textSecondary }]}>
                Meaning Mnemonic:
              </Text>
              <Text style={[styles.mnemonicText, { color: colors.text }]}>
                {item.meaning_mnemonic}
              </Text>
            </View>
          )}

          {item.reading_mnemonic && mode === 'reading' && showDetails && (
            <View style={styles.mnemonicContainer}>
              <Text style={[styles.mnemonicLabel, { color: colors.textSecondary }]}>
                Reading Mnemonic:
              </Text>
              <Text style={[styles.mnemonicText, { color: colors.text }]}>
                {item.reading_mnemonic}
              </Text>
            </View>
          )}

          {item.parts_of_speech && item.parts_of_speech.length > 0 && showDetails && (
            <View style={styles.mnemonicContainer}>
              <Text style={[styles.mnemonicLabel, { color: colors.textSecondary }]}>
                Parts of Speech:
              </Text>
              <Text style={[styles.mnemonicText, { color: colors.text }]}>
                {item.parts_of_speech.join(', ')}
              </Text>
            </View>
          )}

          {item.context_sentences && item.context_sentences.length > 0 && showDetails && (
            <View style={styles.mnemonicContainer}>
              <Text style={[styles.mnemonicLabel, { color: colors.textSecondary }]}>
                Example Sentences:
              </Text>
              {item.context_sentences.slice(0, 2).map((sentence, index) => (
                <View key={index} style={styles.sentenceContainer}>
                  <Text style={[styles.sentenceJapanese, { color: colors.text, fontFamily: 'System' }]}>
                    {sentence.ja}
                  </Text>
                  <Text style={[styles.sentenceEnglish, { color: colors.textSecondary }]}>
                    {sentence.en}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.buttonContainer}>
            {!showDetails && (
              <TouchableOpacity
                style={[styles.showAnswerButton, { backgroundColor: colors.textSecondary }]}
                onPress={() => setShowDetails(true)}
              >
                <Text style={styles.showAnswerButtonText}>Show Details</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.continueButton, { backgroundColor: colors.primary }]}
              onPress={() => {
                try {
                  const correctAnswer = getCorrectAnswer() || '';
                  const correct = selectedAnswer
                    ? selectedAnswer.toLowerCase() === correctAnswer.toLowerCase()
                    : textInput.toLowerCase().trim() === correctAnswer.toLowerCase().trim();
                  onAnswer(correct);
                  setSelectedAnswer(null);
                  setTextInput('');
                  setHasSubmitted(false);
                  setShowDetails(false);
                } catch (error) {
                  console.error('Error in continue button:', error);
                  // Fallback: just continue without checking correctness
                  onAnswer(false);
                  setSelectedAnswer(null);
                  setTextInput('');
                  setHasSubmitted(false);
                  setShowDetails(false);
                }
              }}
            >
              <Text style={styles.continueButtonText}>Continue</Text>
            </TouchableOpacity>
          </View>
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
    fontSize: 64,
    fontWeight: 'bold',
    marginBottom: 5,
    fontFamily: 'System',
  },
  type: {
    fontSize: 14,
    textTransform: 'capitalize',
  },
  question: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 30,
    fontWeight: '500',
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
  correctButton: {
    backgroundColor: 'rgba(52, 168, 83, 0.1)',
  },
  wrongButton: {
    backgroundColor: 'rgba(234, 67, 53, 0.1)',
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
  resultContainer: {
    width: '100%',
    marginTop: 20,
  },
  mnemonicContainer: {
    marginTop: 15,
    padding: 15,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  mnemonicLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  mnemonicText: {
    fontSize: 14,
    lineHeight: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  showAnswerButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  showAnswerButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  continueButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  sentenceContainer: {
    marginTop: 8,
    paddingLeft: 10,
  },
  sentenceJapanese: {
    fontSize: 16,
    marginBottom: 4,
    lineHeight: 22,
  },
  sentenceEnglish: {
    fontSize: 14,
    lineHeight: 18,
    fontStyle: 'italic',
  },
});