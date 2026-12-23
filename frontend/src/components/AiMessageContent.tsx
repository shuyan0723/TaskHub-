import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';

import { COLORS } from '@/theme';

type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'list'; items: string[] };

interface AiMessageContentProps {
  content: string;
  textStyle?: StyleProp<TextStyle>;
}

function parseBlocks(content: string): Block[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: string[] | null = null;

  const flushParagraph = () => {
    const text = paragraph.join('\n').trim();
    if (text) {
      blocks.push({ type: 'paragraph', text });
    }
    paragraph = [];
  };

  const flushList = () => {
    if (list && list.length > 0) {
      blocks.push({ type: 'list', items: list });
    }
    list = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushParagraph();
      flushList();
      continue;
    }

    const heading = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'heading', text: heading[1] });
      continue;
    }

    const listItem = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (listItem) {
      flushParagraph();
      if (!list) {
        list = [];
      }
      list.push(listItem[1]);
      continue;
    }

    if (list) {
      flushList();
    }
    paragraph.push(trimmed);
  }

  flushParagraph();
  flushList();
  return blocks;
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const boldPattern = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = boldPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    nodes.push(
      <Text key={`${keyPrefix}-bold-${match.index}`} style={styles.bold}>
        {match[1]}
      </Text>,
    );
    lastIndex = boldPattern.lastIndex;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function AiMessageContent({ content, textStyle }: AiMessageContentProps) {
  const blocks = parseBlocks(content);
  return (
    <View>
      {blocks.map((block, blockIndex) => {
        if (block.type === 'list') {
          return (
            <View key={`block-${blockIndex}`} style={styles.list}>
              {block.items.map((item, itemIndex) => (
                <View key={`item-${blockIndex}-${itemIndex}`} style={styles.listItem}>
                  <Text style={[textStyle, styles.marker]}>{itemIndex + 1}.</Text>
                  <Text style={[textStyle, styles.listText]}>
                    {renderInline(item, `item-${blockIndex}-${itemIndex}`)}
                  </Text>
                </View>
              ))}
            </View>
          );
        }
        return (
          <Text
            key={`block-${blockIndex}`}
            style={[
              textStyle,
              block.type === 'heading' && styles.heading,
              styles.block,
            ]}
          >
            {renderInline(block.text, `block-${blockIndex}`)}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    marginBottom: 8,
  },
  heading: {
    fontWeight: '800',
    fontSize: 16,
  },
  list: {
    marginBottom: 8,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 5,
  },
  marker: {
    width: 20,
    color: COLORS.primary,
    fontWeight: '700',
  },
  listText: {
    flex: 1,
  },
  bold: {
    fontWeight: '700',
  },
});
