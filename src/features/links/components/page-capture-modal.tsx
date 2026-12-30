import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'

import { Button, HeaderButton, Text } from '@/components/ui'
import { colors, spacing } from '@/theme'

import type { Size } from '../services/crop-square'
import {
  captureView,
  cropSquare,
  SCREENSHOT_SETTLE_MS,
} from '../services/page-capture'
import { SquareCropper, type SquareCrop } from './square-cropper'

type Step =
  | { kind: 'shooting' }
  | { kind: 'loadFailed' }
  | { kind: 'shotFailed' }
  | { kind: 'cropping'; uri: string; size: Size }

export type PageCaptureModalProps = {
  visible: boolean
  /** The page to screenshot. */
  url: string
  onClose: () => void
  /** The cropped square image (a cache file). The modal closes itself first. */
  onCaptured: (uri: string) => void
}

/**
 * Full-screen modal that screenshots a page, then lets the user crop a square out of it.
 *
 * The page loads in a WebView the size of the screen, hidden behind a "taking a screenshot"
 * message, and is captured shortly after it loads. The screenshot then shows with a square crop
 * area to move and resize. Mount it when it opens (`{open && <PageCaptureModal visible … />}`)
 * so each opening starts with a fresh screenshot.
 */
export function PageCaptureModal({
  visible,
  url,
  onClose,
  onCaptured,
}: PageCaptureModalProps) {
  const { t } = useTranslation('addLink')
  const insets = useSafeAreaInsets()
  const frame = useRef<ComponentRef<typeof View>>(null)
  const frameSize = useRef<Size | null>(null)
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [step, setStep] = useState<Step>({ kind: 'shooting' })
  /** Bumped to load the page again, in a new WebView. */
  const [attempt, setAttempt] = useState(0)
  const [crop, setCrop] = useState<SquareCrop | null>(null)
  const [cropping, setCropping] = useState(false)
  const [cropFailed, setCropFailed] = useState(false)

  // A pending screenshot must not run after the modal closes.
  useEffect(
    () => () => {
      if (settle.current) {
        clearTimeout(settle.current)
      }
    },
    []
  )

  function layoutFrame(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout
    frameSize.current = { width, height }
  }

  function pageLoaded() {
    // Android also ends loading after an error: only a page that opened gets its screenshot.
    if (step.kind !== 'shooting' || settle.current) {
      return
    }
    settle.current = setTimeout(
      () => void takeScreenshot(),
      SCREENSHOT_SETTLE_MS
    )
  }

  async function takeScreenshot() {
    try {
      const uri = await captureView(frame)
      const size = frameSize.current
      if (!size) {
        throw new Error('The page has no size yet')
      }
      setCrop(null)
      setStep({ kind: 'cropping', uri, size })
    } catch {
      setStep({ kind: 'shotFailed' })
    }
  }

  function tryAgain() {
    if (settle.current) {
      clearTimeout(settle.current)
    }
    settle.current = null
    setCropFailed(false)
    setStep({ kind: 'shooting' })
    setAttempt(current => current + 1)
  }

  async function useCrop() {
    if (step.kind !== 'cropping' || !crop || cropping) {
      return
    }
    setCropping(true)
    setCropFailed(false)
    try {
      const uri = await cropSquare(step.uri, crop.square, crop.shown)
      onClose()
      onCaptured(uri)
    } catch {
      setCropFailed(true)
      setCropping(false)
    }
  }

  const failure =
    step.kind === 'loadFailed' ? t('capture.loadFailed')
    : step.kind === 'shotFailed' ? t('capture.failed')
    : null

  return (
    <Modal
      visible={visible}
      onRequestClose={onClose}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + spacing.xl,
          },
        ]}
      >
        <View style={styles.header}>
          <HeaderButton
            icon="close"
            accessibilityLabel={t('capture.close')}
            onPress={onClose}
          />
          <Text
            variant="subtitle"
            accessibilityRole="header"
            style={styles.title}
          >
            {step.kind === 'cropping' ? t('crop.title') : t('capture.title')}
          </Text>
        </View>

        {step.kind === 'cropping' ?
          <>
            <Text variant="meta" color="textSecondary" style={styles.inset}>
              {t('crop.hint')}
            </Text>
            <SquareCropper
              uri={step.uri}
              imageSize={step.size}
              onChange={setCrop}
            />
            <View style={[styles.actions, styles.inset]}>
              {cropFailed ?
                <Text
                  variant="meta"
                  color="danger"
                  accessibilityLiveRegion="polite"
                >
                  {t('crop.failed')}
                </Text>
              : null}
              <Button
                icon="crop"
                label={t('crop.use')}
                onPress={useCrop}
                disabled={!crop || cropping}
              />
              <Button
                variant="secondary"
                label={t('crop.retake')}
                onPress={tryAgain}
              />
            </View>
          </>
        : <View style={styles.body}>
            {step.kind === 'shooting' ?
              // The page is drawn (and captured) behind the message: covered, not hidden, so
              // Android still renders it.
              <View
                ref={frame}
                collapsable={false}
                onLayout={layoutFrame}
                style={StyleSheet.absoluteFill}
                testID="page-capture-frame"
              >
                <WebView
                  key={attempt}
                  source={{ uri: url }}
                  onLoadEnd={pageLoaded}
                  onError={() => setStep({ kind: 'loadFailed' })}
                  // Keep pages that open new windows inside the WebView.
                  setSupportMultipleWindows={false}
                  style={styles.page}
                  testID="page-capture-webview"
                />
              </View>
            : null}
            <View
              style={[styles.cover, styles.inset]}
              accessibilityLiveRegion="polite"
            >
              {failure ?
                <>
                  <Text color="textSecondary" style={styles.centered}>
                    {failure}
                  </Text>
                  <Button
                    variant="secondary"
                    label={t('capture.tryAgain')}
                    onPress={tryAgain}
                  />
                </>
              : <>
                  <ActivityIndicator color={colors.primary} size="large" />
                  <Text color="textSecondary" style={styles.centered}>
                    {t('capture.loading')}
                  </Text>
                </>
              }
            </View>
          </View>
        }
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: spacing.lg,
    backgroundColor: colors.background,
  },
  inset: {
    paddingHorizontal: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    // Line the icon up with the content's edge, not its touch target's.
    paddingLeft: spacing.xl - spacing.sm,
    paddingRight: spacing.xl,
  },
  title: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    backgroundColor: colors.background,
  },
  centered: {
    textAlign: 'center',
  },
  actions: {
    gap: spacing.md,
  },
})
