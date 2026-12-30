import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'

import { AppTabBar, TabButton } from '@/components/app-tab-bar'

export default function TabsLayout() {
  const { t } = useTranslation()

  return (
    <Tabs style={styles.container}>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <AppTabBar>
          <TabTrigger name="index" href="/" asChild>
            <TabButton icon="home" label={t('tabs.home')} />
          </TabTrigger>
          <TabTrigger name="collections" href="/collections" asChild>
            <TabButton icon="folder" label={t('tabs.collections')} />
          </TabTrigger>
          <TabTrigger name="tags" href="/tags" asChild>
            <TabButton icon="sell" label={t('tabs.tags')} />
          </TabTrigger>
          <TabTrigger name="account" href="/account" asChild>
            <TabButton icon="account_circle" label={t('tabs.account')} />
          </TabTrigger>
        </AppTabBar>
      </TabList>
    </Tabs>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  slot: { flex: 1 },
})
