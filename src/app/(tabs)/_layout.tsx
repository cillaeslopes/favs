import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { AppTabBar, TabButton } from '@/components/app-tab-bar';

export default function TabsLayout() {
  return (
    <Tabs style={styles.container}>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <AppTabBar>
          <TabTrigger name="index" href="/" asChild>
            <TabButton icon="home" label="Home" />
          </TabTrigger>
          <TabTrigger name="collections" href="/collections" asChild>
            <TabButton icon="folder" label="Collections" />
          </TabTrigger>
          <TabTrigger name="tags" href="/tags" asChild>
            <TabButton icon="sell" label="Tags" />
          </TabTrigger>
        </AppTabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  slot: { flex: 1 },
});
