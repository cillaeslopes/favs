import { useTranslation } from 'react-i18next'
import { Alert, Pressable, StyleSheet, View } from 'react-native'

import { Button, TabPage, Text, TextField } from '@/components/ui'
import { spacing } from '@/theme'

import { useAccountForm } from '../hooks/use-account-form'
import { useAuth } from '../hooks/use-auth'
import { useDeleteAccount } from '../hooks/use-delete-account'
import { useSignOut } from '../hooks/use-sign-out'
import { MIN_PASSWORD_LENGTH } from '../services/credentials'
import type { AuthUser } from '../types'

/**
 * The Account tab: sign in or create an account with email and password, or, once signed in,
 * see which account it is, sign out or delete it. An account is optional and doesn't move any
 * data: deleting it leaves what's saved on the phone.
 */
export function AccountView({ title }: { title: string }) {
  const { t } = useTranslation('account')
  const auth = useAuth()

  return (
    <TabPage title={title}>
      {auth.status === 'signedIn' ?
        <SignedIn user={auth.user} />
      : auth.status === 'signedOut' ?
        <AccountForm />
      : <Text color="textSecondary" accessibilityLiveRegion="polite">
          {t(auth.status === 'loading' ? 'loading' : 'unavailable')}
        </Text>
      }
    </TabPage>
  )
}

function SignedIn({ user }: { user: AuthUser }) {
  const { t } = useTranslation('account')
  const { signingOut, signOut } = useSignOut()

  async function confirmSignOut() {
    if (!(await signOut())) {
      Alert.alert(t('signedIn.signOutFailed'))
    }
  }

  return (
    <View style={styles.section}>
      <Text variant="subtitle" accessibilityRole="header">
        {t('signedIn.title')}
      </Text>
      <Text variant="meta" color="textSecondary">
        {user.email ?
          t('signedIn.email', { email: user.email })
        : t('signedIn.noEmail')}
      </Text>
      <Text color="textSecondary">{t('signedIn.localData')}</Text>
      <Button
        variant="secondary"
        icon="logout"
        label={t('signedIn.signOut')}
        onPress={() => void confirmSignOut()}
        disabled={signingOut}
      />
      <DeleteAccount />
    </View>
  )
}

function DeleteAccount() {
  const { t } = useTranslation('account')
  const deletion = useDeleteAccount()

  async function confirm() {
    // On success Firebase signs out and the screen switches to the sign-in form.
    if (await deletion.confirm()) {
      Alert.alert(t('delete.done'))
    }
  }

  if (!deletion.confirming) {
    return (
      <Button
        variant="secondary"
        label={t('delete.button')}
        onPress={deletion.start}
      />
    )
  }

  return (
    <View style={styles.danger}>
      <Text variant="subtitle" accessibilityRole="header">
        {t('delete.title')}
      </Text>
      <Text color="textSecondary">{t('delete.explanation')}</Text>
      <TextField
        label={t('delete.password')}
        value={deletion.password}
        onChangeText={deletion.setPassword}
        error={
          deletion.passwordMissing ? t('delete.passwordRequired') : undefined
        }
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        returnKeyType="done"
        onSubmitEditing={() => void confirm()}
      />
      {deletion.error ?
        <Text variant="meta" color="danger" accessibilityLiveRegion="polite">
          {t(`errors.request.${deletion.error}`)}
        </Text>
      : null}
      <Button
        label={t('delete.confirm')}
        onPress={() => void confirm()}
        disabled={deletion.deleting}
        dismissesKeyboard
      />
      <Button
        variant="secondary"
        label={t('delete.cancel')}
        onPress={deletion.cancel}
        disabled={deletion.deleting}
      />
    </View>
  )
}

function AccountForm() {
  const { t, i18n } = useTranslation('account')
  const form = useAccountForm({ language: i18n.language })
  const signingUp = form.mode === 'signUp'

  const emailError =
    form.errors.email ? t(`errors.email.${form.errors.email}`) : undefined
  const passwordError =
    form.errors.password === 'tooShort' ?
      t('errors.password.tooShort', { count: MIN_PASSWORD_LENGTH })
    : form.errors.password ? t(`errors.password.${form.errors.password}`)
    : undefined

  return (
    <View style={styles.section}>
      <Text variant="subtitle" accessibilityRole="header">
        {t(signingUp ? 'form.titleSignUp' : 'form.titleSignIn')}
      </Text>
      <Text color="textSecondary">{t('form.intro')}</Text>

      <TextField
        label={t('form.email')}
        value={form.email}
        onChangeText={form.setEmail}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <TextField
        label={t('form.password')}
        value={form.password}
        onChangeText={form.setPassword}
        error={passwordError}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={signingUp ? 'new-password' : 'current-password'}
        returnKeyType="done"
        onSubmitEditing={() => void form.submit()}
      />

      {form.requestError ?
        <Text variant="meta" color="danger" accessibilityLiveRegion="polite">
          {t(`errors.request.${form.requestError}`)}
        </Text>
      : null}
      {form.resetSentTo ?
        <Text
          variant="meta"
          color="textSecondary"
          accessibilityLiveRegion="polite"
        >
          {t('form.resetSent', { email: form.resetSentTo })}
        </Text>
      : null}

      <Button
        icon={signingUp ? 'person' : 'login'}
        label={t(signingUp ? 'form.submitSignUp' : 'form.submitSignIn')}
        onPress={() => void form.submit()}
        disabled={form.busy}
        dismissesKeyboard
      />

      <View style={styles.links}>
        {signingUp ? null : (
          <TextAction
            label={t('form.forgotPassword')}
            onPress={() => void form.resetPassword()}
            disabled={form.busy}
          />
        )}
        <TextAction
          label={t(signingUp ? 'form.switchToSignIn' : 'form.switchToSignUp')}
          onPress={form.toggleMode}
          disabled={form.busy}
        />
      </View>
    </View>
  )
}

type TextActionProps = { label: string; onPress: () => void; disabled: boolean }

function TextAction({ label, onPress, disabled }: TextActionProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      hitSlop={spacing.sm}
      style={({ pressed }) => [
        styles.textAction,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text color="primary">{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.lg,
  },
  danger: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
  },
  links: {
    alignItems: 'center',
    gap: spacing.md,
  },
  textAction: {
    paddingVertical: spacing.sm,
  },
  dimmed: {
    opacity: 0.6,
  },
})
