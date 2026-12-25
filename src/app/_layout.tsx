
import { DarkTheme, DefaultTheme, Tabs, ThemeProvider } from 'expo-router';
import { useAppTheme } from '../components/theme-context';

export default function RootLayout() {
  const { darkMode } = useAppTheme();

  return (
    <ThemeProvider value={darkMode ? DarkTheme : DefaultTheme}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: '#7653D6',
          tabBarInactiveTintColor: darkMode ? '#B9B2CC' : '#85869B',
          tabBarStyle: {
            backgroundColor: darkMode ? '#29263D' : '#FFFFFF',
            borderTopColor: darkMode ? '#403B55' : '#EEEEF5',
          },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="stock" options={{ title: 'Stock' }} />
        <Tabs.Screen name="voice" options={{ title: 'Voice AI' }} />
        <Tabs.Screen name="sales" options={{ title: 'Sales' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />

        <Tabs.Screen name="expenses" options={{ href: null }} />
        <Tabs.Screen name="reminders" options={{ href: null }} />
        <Tabs.Screen name="insights" options={{ href: null }} />
        <Tabs.Screen name="customers" options={{ href: null }} />
        <Tabs.Screen name="chat" options={{ href: null }} />
        <Tabs.Screen name="explore" options={{ href: null }} />
      </Tabs>
    </ThemeProvider>
  );
}
