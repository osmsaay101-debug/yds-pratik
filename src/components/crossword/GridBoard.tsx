import React, { memo, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ZoomIn, ZoomOut } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeContext';
import { CrosswordPuzzle, Direction, PuzzleUserState } from '../../types';

interface GridBoardProps {
  puzzle: CrosswordPuzzle;
  userState: PuzzleUserState;
  selectedCell: { row: number; col: number } | null;
  activeDirection: Direction;
  activeWordId: string | null;
  onSelectCell: (row: number, col: number) => void;
}

interface GridTileProps {
  row: number;
  col: number;
  cellSize: number;
  letterFontSize: number;
  letter: string;
  number: number | null;
  bgColor: string;
  textColor: string;
  borderColor: string;
  numberColor: string;
  isFocused: boolean;
  onSelect: (row: number, col: number) => void;
}

const GridTile = memo(function GridTile({
  row,
  col,
  cellSize,
  letterFontSize,
  letter,
  number,
  bgColor,
  textColor,
  borderColor,
  numberColor,
  isFocused,
  onSelect,
}: GridTileProps) {
  return (
    <Pressable
      onPressIn={() => onSelect(row, col)}
      style={[
        styles.tile,
        {
          width: cellSize,
          height: cellSize,
          backgroundColor: bgColor,
          borderColor,
          borderWidth: isFocused ? 2 : 1,
          borderBottomWidth: isFocused ? 2.5 : 2.5,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Satır ${row + 1} Sütun ${col + 1}${
        letter ? ` Harf ${letter}` : ' Boş'
      }`}
    >
      {number !== null && (
        <Text
          style={[
            styles.cellNumber,
            {
              color: numberColor,
              fontSize: Math.max(8, Math.round(cellSize * 0.24)),
            },
          ]}
        >
          {number}
        </Text>
      )}
      <Text
        style={[
          styles.cellLetter,
          {
            color: textColor,
            fontSize: letterFontSize,
          },
        ]}
      >
        {letter}
      </Text>
    </Pressable>
  );
});

export function GridBoard({
  puzzle,
  userState,
  selectedCell,
  activeDirection,
  activeWordId,
  onSelectCell,
}: GridBoardProps) {
  const { colors, isDark } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const [zoomScale, setZoomScale] = useState(1);

  // Auto-crop grid to active bounding box so tiles are larger & no wasted black borders
  const bounds = useMemo(() => {
    let minR = puzzle.size;
    let maxR = -1;
    let minC = puzzle.size;
    let maxC = -1;
    for (let r = 0; r < puzzle.size; r++) {
      for (let c = 0; c < puzzle.size; c++) {
        if (puzzle.grid[r][c].letter !== null) {
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
        }
      }
    }
    if (maxR < minR) {
      return { minR: 0, maxR: puzzle.size - 1, minC: 0, maxC: puzzle.size - 1 };
    }
    return { minR, maxR, minC, maxC };
  }, [puzzle]);

  const visibleCols = bounds.maxC - bounds.minC + 1;
  const visibleRows = bounds.maxR - bounds.minR + 1;

  const solvedWordSet = useMemo(
    () => new Set(userState.solvedWordIds),
    [userState.solvedWordIds]
  );

  const wrongCellKeys = useMemo(() => {
    const wrong = new Set<string>();
    for (const pw of puzzle.words) {
      if (solvedWordSet.has(pw.id)) continue;
      const dr = pw.direction === 'down' ? 1 : 0;
      const dc = pw.direction === 'across' ? 1 : 0;
      let allFilled = true;
      let allCorrect = true;
      const coords: { key: string; expected: string; actual: string }[] = [];

      for (let i = 0; i < pw.length; i++) {
        const r = pw.row + dr * i;
        const c = pw.col + dc * i;
        const key = `${r},${c}`;
        const actual = userState.letters[key] ?? '';
        const expected = pw.word[i];
        if (!actual) {
          allFilled = false;
          break;
        }
        if (actual !== expected) {
          allCorrect = false;
        }
        coords.push({ key, expected, actual });
      }

      if (allFilled && !allCorrect) {
        for (const item of coords) {
          if (item.actual !== item.expected) {
            wrong.add(item.key);
          }
        }
      }
    }
    return wrong;
  }, [puzzle.words, solvedWordSet, userState.letters]);

  const tileGap = 3;
  const availableWidth = Math.min(screenWidth, 460) - 36;
  const maxColsForFit = Math.max(visibleCols, 7);
  const baseCellSize = Math.floor(
    (availableWidth - (maxColsForFit - 1) * tileGap) / maxColsForFit
  );
  const cellSize = Math.max(28, Math.min(44, Math.round(baseCellSize * zoomScale)));
  const letterFontSize = Math.max(16, Math.min(22, Math.round(cellSize * 0.56)));

  const handleZoomIn = () =>
    setZoomScale((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))));
  const handleZoomOut = () =>
    setZoomScale((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))));

  const rowIndices = useMemo(
    () => Array.from({ length: visibleRows }, (_, i) => bounds.minR + i),
    [bounds.minR, visibleRows]
  );
  const colIndices = useMemo(
    () => Array.from({ length: visibleCols }, (_, i) => bounds.minC + i),
    [bounds.minC, visibleCols]
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.zoomControls}>
        <Pressable
          onPress={handleZoomOut}
          style={[
            styles.zoomBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          accessibilityLabel="Izgarayı küçült"
        >
          <ZoomOut size={16} color={colors.textSecondary} />
        </Pressable>
        <Pressable
          onPress={handleZoomIn}
          style={[
            styles.zoomBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          accessibilityLabel="Izgarayı büyüt"
        >
          <ZoomIn size={16} color={colors.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollVertical}
        showsVerticalScrollIndicator={false}
      >
        <ScrollView
          horizontal
          contentContainerStyle={styles.scrollHorizontal}
          showsHorizontalScrollIndicator={false}
        >
          <View
            style={[
              styles.boardSurface,
              {
                backgroundColor: isDark
                  ? 'rgba(30, 41, 59, 0.55)'
                  : 'rgba(226, 232, 240, 0.48)',
                borderColor: colors.border,
              },
            ]}
          >
            {rowIndices.map((rIdx) => (
              <View key={rIdx} style={[styles.row, { gap: tileGap }]}>
                {colIndices.map((cIdx) => {
                  const cell = puzzle.grid[rIdx][cIdx];
                  const key = `${rIdx},${cIdx}`;

                  if (cell.letter === null) {
                    return (
                      <View
                        key={key}
                        style={{ width: cellSize, height: cellSize }}
                      />
                    );
                  }

                  const isFocused =
                    selectedCell?.row === rIdx && selectedCell?.col === cIdx;

                  const isInActiveWord =
                    activeWordId !== null &&
                    ((activeDirection === 'across' &&
                      cell.acrossWordId === activeWordId) ||
                      (activeDirection === 'down' &&
                        cell.downWordId === activeWordId));

                  const isSolved =
                    (cell.acrossWordId !== null &&
                      solvedWordSet.has(cell.acrossWordId)) ||
                    (cell.downWordId !== null &&
                      solvedWordSet.has(cell.downWordId));

                  const isHinted = Boolean(userState.hintedCells[key]);
                  const isWrong = wrongCellKeys.has(key);
                  const letter = userState.letters[key] ?? '';

                  let bgColor = colors.surface;
                  let textColor = colors.text;
                  let borderColor = colors.border;

                  if (isSolved) {
                    bgColor = colors.successBg;
                    textColor = colors.success;
                    borderColor = colors.success;
                  } else if (isWrong) {
                    bgColor = colors.errorBg;
                    textColor = colors.error;
                    borderColor = colors.error;
                  } else if (isHinted) {
                    bgColor = colors.warningBg;
                    textColor = colors.warning;
                    borderColor = colors.warning;
                  }

                  if (isInActiveWord && !isSolved) {
                    bgColor = isWrong
                      ? colors.errorBg
                      : colors.activeRowHighlight;
                    borderColor = isWrong ? colors.error : colors.accent;
                  }

                  if (isFocused) {
                    bgColor = isSolved
                      ? colors.successBg
                      : colors.activeCellBackground;
                    borderColor = colors.accent;
                  }

                  return (
                    <GridTile
                      key={key}
                      row={rIdx}
                      col={cIdx}
                      cellSize={cellSize}
                      letterFontSize={letterFontSize}
                      letter={letter}
                      number={cell.number}
                      bgColor={bgColor}
                      textColor={textColor}
                      borderColor={borderColor}
                      numberColor={colors.textSecondary}
                      isFocused={isFocused}
                      onSelect={onSelectCell}
                    />
                  );
                })}
              </View>
            ))}
          </View>
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    position: 'relative',
  },
  zoomControls: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    zIndex: 10,
    flexDirection: 'row',
    gap: 6,
  },
  zoomBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollVertical: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 10,
  },
  scrollHorizontal: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  boardSurface: {
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    gap: 3,
  },
  row: {
    flexDirection: 'row',
  },
  tile: {
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cellNumber: {
    position: 'absolute',
    top: 1,
    left: 3,
    fontWeight: '700',
    lineHeight: 11,
  },
  cellLetter: {
    fontWeight: '800',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
});
