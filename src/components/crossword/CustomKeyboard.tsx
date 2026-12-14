import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Delete, Lightbulb } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeContext';

const EN_ROW_1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const EN_ROW_2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
const EN_ROW_3 = ['Z', 'X', 'C', 'V', 'B', 'N', 'M'];

// 29-letter Turkish QWERTY layout (all Turkish letters including Ç, Ğ, I, İ, Ö, Ş, Ü)
const TR_ROW_1 = ['E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'Ğ', 'Ü'];
const TR_ROW_2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ş', 'İ'];
const TR_ROW_3 = ['Z', 'C', 'V', 'B', 'N', 'M', 'Ö', 'Ç'];

interface CustomKeyboardProps {
  language?: 'en' | 'tr';
  onKeyPress: (letter: string) => void;
  onBackspace: () => void;
  onHintLetter: () => void;
  disabled?: boolean;
}

interface KeyButtonProps {
  label?: string;
  onPress: () => void;
  disabled?: boolean;
  flex?: number;
  backgroundColor: string;
  pressedColor: string;
  textColor: string;
  borderColor: string;
  compact?: boolean;
  children?: React.ReactNode;
  accessibilityLabel: string;
}

/**
 * Memoized key button firing onPressIn for instant zero-latency mobile typing.
 */
const KeyButton = memo(function KeyButton({
  label,
  onPress,
  disabled,
  flex = 1,
  backgroundColor,
  pressedColor,
  textColor,
  borderColor,
  compact = false,
  children,
  accessibilityLabel,
}: KeyButtonProps) {
  return (
    <Pressable
      disabled={disabled}
      onPressIn={onPress}
      style={({ pressed }) => [
        styles.key,
        {
          flex,
          backgroundColor: pressed ? pressedColor : backgroundColor,
          borderColor,
          opacity: disabled ? 0.5 : 1,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {children ?? (
        <Text
          style={[
            styles.keyText,
            compact && styles.keyTextCompact,
            { color: textColor },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
});

/**
 * Özel Sanal Klavye (0ms Gecikmeli):
 * - TR → EN modunda yalnızca 26 İngilizce harf (A–Z)
 * - EN → TR modunda yalnızca 29 Türkçe harf (A–Z + Ç, Ğ, İ, Ö, Ş, Ü)
 * - onPressIn ile parmak dokunduğu anda tepki verir.
 */
export const CustomKeyboard = memo(function CustomKeyboard({
  language = 'en',
  onKeyPress,
  onBackspace,
  onHintLetter,
  disabled = false,
}: CustomKeyboardProps) {
  const { colors } = useTheme();
  const isTr = language === 'tr';

  const row1 = isTr ? TR_ROW_1 : EN_ROW_1;
  const row2 = isTr ? TR_ROW_2 : EN_ROW_2;
  const row3 = isTr ? TR_ROW_3 : EN_ROW_3;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.keyboardBg, borderTopColor: colors.border },
      ]}
    >
      <View style={styles.row}>
        {row1.map((letter) => (
          <KeyButton
            key={letter}
            label={letter}
            compact={isTr}
            disabled={disabled}
            onPress={() => onKeyPress(letter)}
            backgroundColor={colors.keySurface}
            pressedColor={colors.activeRowHighlight}
            textColor={colors.text}
            borderColor={colors.border}
            accessibilityLabel={letter}
          />
        ))}
      </View>

      <View style={[styles.row, !isTr && styles.rowMiddleEn]}>
        {row2.map((letter) => (
          <KeyButton
            key={letter}
            label={letter}
            compact={isTr}
            disabled={disabled}
            onPress={() => onKeyPress(letter)}
            backgroundColor={colors.keySurface}
            pressedColor={colors.activeRowHighlight}
            textColor={colors.text}
            borderColor={colors.border}
            accessibilityLabel={letter}
          />
        ))}
      </View>

      <View style={styles.row}>
        <KeyButton
          flex={isTr ? 1.45 : 1.55}
          disabled={disabled}
          onPress={onHintLetter}
          backgroundColor={colors.warningBg}
          pressedColor={colors.border}
          textColor={colors.warning}
          borderColor={colors.warning}
          accessibilityLabel="1 harf ipucu aç"
        >
          <View style={styles.specialContent}>
            <Lightbulb size={15} color={colors.warning} />
            <Text style={[styles.specialText, { color: colors.warning }]}>
              İpucu
            </Text>
          </View>
        </KeyButton>

        {row3.map((letter) => (
          <KeyButton
            key={letter}
            label={letter}
            compact={isTr}
            disabled={disabled}
            onPress={() => onKeyPress(letter)}
            backgroundColor={colors.keySurface}
            pressedColor={colors.activeRowHighlight}
            textColor={colors.text}
            borderColor={colors.border}
            accessibilityLabel={letter}
          />
        ))}

        <KeyButton
          flex={isTr ? 1.45 : 1.55}
          disabled={disabled}
          onPress={onBackspace}
          backgroundColor={colors.keySpecialSurface}
          pressedColor={colors.border}
          textColor={colors.text}
          borderColor={colors.border}
          accessibilityLabel="Sil"
        >
          <Delete size={19} color={colors.text} />
        </KeyButton>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 5,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 7,
    borderTopWidth: 1,
  },
  row: {
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'center',
  },
  rowMiddleEn: {
    paddingHorizontal: 14,
  },
  key: {
    height: 45,
    borderRadius: 9,
    borderWidth: 1,
    borderBottomWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 17,
    fontWeight: '700',
  },
  keyTextCompact: {
    fontSize: 15,
  },
  specialContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  specialText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});
