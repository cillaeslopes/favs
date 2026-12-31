import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Share } from 'react-native'

import { HeaderButton, Menu, type MenuAnchor } from '@/components/ui'
import { apiUrl } from '@/lib/api'

import { useShares } from '../hooks/use-shares'
import type { ShareTarget } from '../types'

export type ShareButtonProps = {
  target: ShareTarget & { name: string }
}

/**
 * Header button that sends a link to a collection or group through the system share sheet
 * (WhatsApp or any other app). Once it's shared, the button offers to send the link again or to
 * stop sharing.
 */
export function ShareButton({ target }: ShareButtonProps) {
  const { t } = useTranslation(['shares', 'common'])
  const { mine, share, stopSharing } = useShares()
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null)
  const [busy, setBusy] = useState(false)
  const current = mine.find(
    ({ type, targetId }) => type === target.type && targetId === target.id
  )

  async function send() {
    if (busy) {
      return
    }
    setBusy(true)
    try {
      const { token } = await share(target)
      const url = apiUrl(`/s/${token}`)
      // `title` is the subject, for apps like email.
      await Share.share({
        title: target.name,
        message: t(`message.${target.type}`, { name: target.name, url }),
      })
    } catch {
      Alert.alert(t('share.failed'))
    }
    setBusy(false)
  }

  function confirmStop(token: string) {
    Alert.alert(t('stop.title'), t('stop.message'), [
      { text: t('common:actions.cancel'), style: 'cancel' },
      {
        text: t('stop.confirm'),
        style: 'destructive',
        onPress: async () => {
          try {
            await stopSharing(token)
          } catch {
            Alert.alert(t('stop.failed'))
          }
        },
      },
    ])
  }

  return (
    <>
      <HeaderButton
        icon="share"
        accessibilityLabel={t(`share.${target.type}`)}
        onPress={({ nativeEvent }) => {
          if (current) {
            setMenuAnchor({
              x: nativeEvent.pageX ?? 0,
              y: nativeEvent.pageY ?? 0,
            })
          } else {
            void send()
          }
        }}
      />
      {current ?
        <Menu
          visible={menuAnchor !== null}
          anchor={menuAnchor ?? { x: 0, y: 0 }}
          onClose={() => setMenuAnchor(null)}
          closeLabel={t('menu.close')}
          items={[
            {
              key: 'send',
              label: t('menu.send'),
              icon: 'share',
              onPress: () => void send(),
            },
            {
              key: 'stop',
              label: t('menu.stop'),
              icon: 'link_off',
              destructive: true,
              onPress: () => confirmStop(current.token),
            },
          ]}
        />
      : null}
    </>
  )
}
