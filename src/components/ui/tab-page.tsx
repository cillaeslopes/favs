import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors, spacing } from '@/theme'

import { Text } from './text'

const CONTENT_MAX_WIDTH = 640

export type TabPageProps = {
  title: string
  children: ReactNode
  /**
   * Below the scrolling content, e.g. an `ActionBar`, or an absolutely positioned `Fab` (then
   * add its height to `bottomSpace`).
   */
  footer?: ReactNode
  /** Extra space after the content, so the last item can scroll clear of a floating footer. */
  bottomSpace?: number
}

/** A tab's page: scrolling content under a title, and an optional footer that stays in place. */
export function TabPage({
  title,
  children,
  footer,
  bottomSpace = 0,
}: TabPageProps) {
  const insets = useSafeAreaInsets()

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: bottomSpace + spacing.xxxl,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          {children}
        </View>
      </ScrollView>
      {footer}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
  },
  content: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    gap: spacing.xxl,
  },
})
