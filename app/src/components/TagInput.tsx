import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { HIT_TARGET_MIN, radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Chip } from './Chip';

export interface TagInputProps {
  tags: string[];
  onChangeTags: (tags: string[]) => void;
  suggestions: string[];
  placeholder?: string;
}

function cleanTag(raw: string): string {
  return raw.trim().toLowerCase().replace(/^#+/, '').replace(/,/g, '');
}

/**
 * Tag composer: typing + Enter or comma creates removable pill chips,
 * paired with filtered suggestions from previously used local tags.
 */
export function TagInput({
  tags,
  onChangeTags,
  suggestions,
  placeholder = 'Add tags (comma or Enter)...',
}: TagInputProps) {
  const { colors } = useTheme();
  const [draft, setDraft] = useState('');

  const addTag = (raw: string) => {
    const cleaned = cleanTag(raw);
    if (!cleaned) return;
    if (!tags.includes(cleaned)) {
      onChangeTags([...tags, cleaned]);
    }
    setDraft('');
  };

  const removeTag = (target: string) => {
    onChangeTags(tags.filter((t) => t !== target));
  };

  const handleChangeText = (value: string) => {
    if (value.includes(',')) {
      const parts = value.split(',');
      const completed = parts.slice(0, -1).map(cleanTag).filter(Boolean);
      const nextTags = [...tags];
      for (const item of completed) {
        if (!nextTags.includes(item)) nextTags.push(item);
      }
      if (completed.length > 0) {
        onChangeTags(nextTags);
      }
      setDraft(parts[parts.length - 1] ?? '');
      return;
    }
    setDraft(value);
  };

  const filteredSuggestions = useMemo(() => {
    const query = cleanTag(draft);
    const activeSet = new Set(tags);
    return suggestions
      .filter((s) => !activeSet.has(s) && (!query || s.includes(query)))
      .slice(0, 8);
  }, [draft, suggestions, tags]);

  return (
    <View>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <TextInput
          value={draft}
          onChangeText={handleChangeText}
          onSubmitEditing={() => addTag(draft)}
          blurOnSubmit={false}
          returnKeyType="done"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={placeholder}
          placeholderTextColor={colors.textDisabled}
          accessibilityLabel="Add tag"
          style={[styles.input, { color: colors.textPrimary }]}
        />
      </View>

      {tags.length > 0 ? (
        <View style={styles.chipRow}>
          {tags.map((tag) => (
            <Chip
              key={tag}
              label={`#${tag}`}
              removable
              onRemove={() => removeTag(tag)}
            />
          ))}
        </View>
      ) : null}

      {filteredSuggestions.length > 0 ? (
        <View style={styles.suggestionsSection}>
          <Text
            style={[styles.suggestionLabel, { color: colors.textSecondary }]}
          >
            Suggested tags
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionRow}
            keyboardShouldPersistTaps="handled"
          >
            {filteredSuggestions.map((item) => (
              <Chip
                key={item}
                label={`+ ${item}`}
                compact
                onPress={() => addTag(item)}
                accessibilityLabel={`Add suggested tag ${item}`}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inputWrap: {
    minHeight: HIT_TARGET_MIN,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  input: {
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: typography.body.fontWeight,
    paddingVertical: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  suggestionsSection: {
    marginTop: spacing.sm,
  },
  suggestionLabel: {
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: typography.caption.fontWeight,
    marginBottom: spacing.xs,
  },
  suggestionRow: {
    gap: spacing.xs,
    paddingRight: spacing.md,
  },
});
