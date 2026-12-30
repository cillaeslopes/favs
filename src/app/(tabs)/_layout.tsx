import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { AppTabBar, TabButton } from '@/components/app-tab-bar';
import { useAuth } from '@/features/auth';

export default function TabsLayout() {
  const { t } = useTranslation();
  // Without a Firebase config there are no accounts: no Account tab (not rendering a trigger
  // removes the tab). The config can't change while the app runs, so the tabs stay stable.
  const accountsAvailable = useAuth().status !== 'unavailable';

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
          {accountsAvailable ? (
            <TabTrigger name="account" href="/account" asChild>
              <TabButton icon="account_circle" label={t('tabs.account')} />
            </TabTrigger>
          ) : null}
        </AppTabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  slot: { flex: 1 },
});
