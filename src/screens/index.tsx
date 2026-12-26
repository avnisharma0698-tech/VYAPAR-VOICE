
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getData } from '../components/storage';
import { useAppTheme } from '../components/theme-context';

type Product = { id: string; name: string; quantity: number; price: number };
type Sale = { id: string; name: string; quantity: number; unitPrice: number; amount: number; time: string };
type Customer = { id: string; name: string; phone: string };
type Reminder = { id: string; title: string; date: string; done: boolean };
type Expense = {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
};

const COLORS = {
  background: '#F7F7FC',
  purple: '#7653D6',
  blue: '#3985E8',
  teal: '#18A889',
  orange: '#EF9145',
  pink: '#D65D8A',
  dark: '#202139',
  muted: '#85869B',
  white: '#FFFFFF',
};

const shortcuts = [
  { icon: '📦', title: 'Inventory', color: '#E1F5EF', accent: '#18A889' },
  { icon: '🧾', title: 'Billing', color: '#FFF0E2', accent: '#EF9145' },
  { icon: '👥', title: 'Customers', color: '#FCE8F0', accent: '#D65D8A' },
  { icon: '🔔', title: 'Reminders', color: '#FFF5D9', accent: '#C49321' },
  { icon: '💸', title: 'Expenses', color: '#F0E8FF', accent: '#7653D6' },
];

export default function HomeScreen() {
  const { colors, darkMode } = useAppTheme();
  const navigation = useNavigation<any>();

  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadDashboardData() {
        try {
          const [
            savedProducts,
            savedSales,
            savedCustomers,
            savedReminders,
            savedExpenses,
          ] = await Promise.all([
            getData<Product[]>('products', []),
            getData<Sale[]>('sales', []),
            getData<Customer[]>('customers', []),
            getData<Reminder[]>('reminders', []),
            getData<Expense[]>('expenses', []),
          ]);

          if (active) {
            setProducts(savedProducts);
            setSales(savedSales);
            setCustomers(savedCustomers);
            setReminders(savedReminders);
            setExpenses(savedExpenses);
          }
        } catch (error) {
          console.error('Could not load dashboard data:', error);
        } finally {
          if (active) setDataLoading(false);
        }
      }

      loadDashboardData();

      return () => {
        active = false;
      };
    }, [])
  );

  const totalRevenue = sales.reduce(
    (sum, sale) => sum + Number(sale.amount || 0),
    0
  );

  const totalExpenses = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const netBalance = totalRevenue - totalExpenses;

  const lowStockCount = products.filter(
    (product) => Number(product.quantity) <= 5
  ).length;

  const pendingReminders = reminders.filter(
    (item) => !item.done
  ).length;

  const recentSales = sales.slice(0, 3);

  const [activeTab, setActiveTab] = useState('Home');
  const [isListening, setIsListening] = useState(false);

  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.12,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [pulse]);

  const openFeature = (name: string) => {
    if (
      name === 'Inventory' ||
      name === 'Stock' ||
      name === 'Low Stock Alerts'
    ) {
      navigation.navigate('Stock');
    } else if (
      name === 'Billing' ||
      name === 'Sales' ||
      name === 'Sales History'
    ) {
      navigation.navigate('Sales');
    } else if (name === 'Customers') {
      navigation.navigate('Customers');
    } else if (name === 'Reminders') {
      	navigation.navigate('Reminders');
    } else if (name === 'Expenses') {
      navigation.navigate('Expenses');
    } else if (name === 'Voice') {
      navigation.navigate('Voice AI');
    } else if (
      name === 'Business Profile' ||
      name === 'Profile'
    ) {
      navigation.navigate('Profile');
    }
  };

  const handleVoice = () => {
    setIsListening(!isListening);

    Alert.alert(
      'VYAPAR VOICE',
      isListening
        ? 'Voice assistant stopped.'
        : 'Voice assistant UI is ready. Microphone integration comes in a later stage.'
    );
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: colors.background },
      ]}
    >
      <StatusBar
        barStyle={darkMode ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.brand, { color: colors.text }]}>
              VYAPAR
              <Text style={styles.brandAccent}> VOICE</Text>
            </Text>

            <Text style={[styles.tagline, { color: colors.muted }]}>
              Your Business, Your Voice.
            </Text>
          </View>

          <Pressable
            style={styles.profile}
            onPress={() => openFeature('Business Profile')}
          >
            <Text style={styles.profileIcon}>👤</Text>
          </Pressable>
        </View>

        {/* WELCOME */}
        <View style={styles.welcome}>
          <View>
            <Text style={[styles.greeting, { color: colors.text }]}>
              Hello, Business Owner 👋
            </Text>

            <Text style={[styles.welcomeText, { color: colors.muted }]}>
              Let's grow your business today.
            </Text>
          </View>

          <Text style={styles.sunIcon}>☀️</Text>
        </View>

        {/* SALES CARD */}
        <View style={styles.salesCard}>
          <View style={styles.salesTop}>
            <View>
              <Text style={styles.salesLabel}>
                TOTAL RECORDED SALES
              </Text>

              <Text style={styles.salesAmount}>
                {dataLoading
                  ? 'Loading...'
                  : `₹ ${totalRevenue.toLocaleString('en-IN')}`}
              </Text>
            </View>

            <View style={styles.growthBadge}>
              <Text style={styles.growthText}>Live Data</Text>
            </View>
          </View>

          <View style={styles.salesDivider} />

          <View style={styles.salesBottom}>
            <View>
              <Text style={styles.salesSmallLabel}>
                Total Orders
              </Text>
              <Text style={styles.salesSmallValue}>
                {dataLoading ? '—' : sales.length}
              </Text>
            </View>

            <View>
              <Text style={styles.salesSmallLabel}>
                Products
              </Text>
              <Text style={styles.salesSmallValue}>
                {dataLoading ? '—' : products.length}
              </Text>
            </View>

            <View>
              <Text style={styles.salesSmallLabel}>
                Customers
              </Text>
              <Text style={styles.salesSmallValue}>
                {dataLoading ? '—' : customers.length}
              </Text>
            </View>
          </View>
        </View>

        {/* EXPENSES AND NET BALANCE */}
        <View style={styles.financeRow}>
          <Pressable
            onPress={() => navigation.navigate('Expenses')}
            style={[
              styles.financeCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={styles.financeIcon}>💸</Text>

            <Text style={[styles.financeLabel, { color: colors.muted }]}>
              Total Expenses
            </Text>

            <Text style={styles.expenseAmount}>
              {dataLoading
                ? 'Loading...'
                : `₹${totalExpenses.toLocaleString('en-IN')}`}
            </Text>

            <Text style={[styles.financeHint, { color: colors.muted }]}>
              View expenses →
            </Text>
          </Pressable>

          <View
            style={[
              styles.financeCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={styles.financeIcon}>📊</Text>

            <Text style={[styles.financeLabel, { color: colors.muted }]}>
              Net Balance
            </Text>

            <Text
              style={[
                styles.netAmount,
                { color: netBalance >= 0 ? '#18A889' : '#E45D65' },
              ]}
            >
              {dataLoading
                ? 'Loading...'
                : `₹${netBalance.toLocaleString('en-IN')}`}
            </Text>

            <Text style={[styles.financeHint, { color: colors.muted }]}>
              Sales − Expenses
            </Text>
          </View>
        </View>

        {/* QUICK ACTIONS */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Quick Actions
          </Text>

          <Text style={[styles.sectionHint, { color: colors.muted }]}>
            Manage your business
          </Text>
        </View>

        <View style={styles.shortcutGrid}>
          {shortcuts.map((item) => (
            <Pressable
              key={item.title}
              style={[
                styles.shortcutCard,
                { backgroundColor: colors.card },
              ]}
              onPress={() => openFeature(item.title)}
            >
              <View
                style={[
                  styles.shortcutIcon,
                  { backgroundColor: item.color },
                ]}
              >
                <Text style={styles.shortcutEmoji}>
                  {item.icon}
                </Text>
              </View>

              <Text
                style={[
                  styles.shortcutTitle,
                  { color: colors.text },
                ]}
              >
                {item.title}
              </Text>

              <Text
                style={[
                  styles.shortcutArrow,
                  { color: item.accent },
                ]}
              >
                {item.title === 'Reminders'
                  ? `${pendingReminders} pending`
                  : 'Explore →'}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* VOICE ASSISTANT */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Your AI Assistant
          </Text>

          <Text style={[styles.sectionHint, { color: colors.muted }]}>
            Talk to your business
          </Text>
        </View>

        <View
          style={[
            styles.voiceCard,
            { backgroundColor: darkMode ? colors.card : '#EDE8FF' },
          ]}
        >
          <View style={styles.voiceTextArea}>
            <Text style={styles.voiceTitle}>
              VYAPAR VOICE
            </Text>

            <Text style={[styles.voiceDescription, { color: colors.muted }]}>
              Manage your shop with simple voice commands.
            </Text>

            <Text style={styles.voiceExample}>
              "Show today's sales"
            </Text>
          </View>

          <Animated.View style={{ transform: [{ scale: pulse }] }}>
            <Pressable
              style={styles.micButton}
              onPress={handleVoice}
            >
              <Text style={styles.micIcon}>🎙️</Text>
            </Pressable>
          </Animated.View>
        </View>

        {/* STOCK ALERT */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Stock Overview
          </Text>

          <Pressable onPress={() => openFeature('Inventory')}>
            <Text style={styles.seeAll}>See all →</Text>
          </Pressable>
        </View>

        <Pressable
          style={[
            styles.stockCard,
            { backgroundColor: colors.card },
          ]}
          onPress={() => openFeature('Low Stock Alerts')}
        >
          <View style={styles.stockIcon}>
            <Text style={{ fontSize: 24 }}>⚠️</Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.stockTitle, { color: colors.text }]}>
              Low Stock Alert
            </Text>

            <Text style={[styles.stockDescription, { color: colors.muted }]}>
              {dataLoading
                ? 'Checking inventory...'
                : lowStockCount === 0
                  ? 'All products are above the low-stock level.'
                  : `${lowStockCount} product${lowStockCount === 1 ? '' : 's'} need restocking.`}
            </Text>
          </View>

          <Text style={styles.stockArrow}>›</Text>
        </Pressable>

        {/* RECENT SALES */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Recent Sales
          </Text>

          <Pressable onPress={() => openFeature('Sales History')}>
            <Text style={styles.seeAll}>View all →</Text>
          </Pressable>
        </View>

        {dataLoading ? (
          <Text style={{ color: colors.muted }}>
            Loading sales...
          </Text>
        ) : recentSales.length === 0 ? (
          <Text style={{ color: colors.muted }}>
            No sales recorded yet. Add a sale to see it here.
          </Text>
        ) : (
          recentSales.map((item) => (
            <View
              style={[
                styles.transaction,
                { backgroundColor: colors.card },
              ]}
              key={item.id}
            >
              <View
                style={[
                  styles.transactionIcon,
                  { backgroundColor: '#E1F5EF' },
                ]}
              >
                <Text style={{ fontSize: 21 }}>🛍️</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.transactionName,
                    { color: colors.text },
                  ]}
                >
                  {item.name} × {item.quantity}
                </Text>

                <Text
                  style={[
                    styles.transactionTime,
                    { color: colors.muted },
                  ]}
                >
                  {item.time || 'Recorded sale'}
                </Text>
              </View>

              <Text style={styles.transactionAmount}>
                + ₹{Number(item.amount || 0).toLocaleString('en-IN')}
              </Text>
            </View>
          ))
        )}

        <Text style={[styles.footer, { color: colors.muted }]}>
          Made for your business 💜
        </Text>
      </ScrollView>

      {/* BOTTOM NAVIGATION */}
      <View
        style={[
          styles.bottomNav,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
          },
        ]}
      >
        {[
          { name: 'Home', icon: '🏠' },
          { name: 'Stock', icon: '📦' },
          { name: 'Voice', icon: '🎙️' },
          { name: 'Sales', icon: '🧾' },
          { name: 'Profile', icon: '👤' },
        ].map((tab) => (
          <Pressable
            key={tab.name}
            style={styles.navItem}
            onPress={() => {
              setActiveTab(tab.name);
              if (tab.name !== 'Home') {
                openFeature(tab.name);
              }
            }}
          >
            <Text
              style={[
                styles.navIcon,
                activeTab === tab.name && styles.activeNavIcon,
              ]}
            >
              {tab.icon}
            </Text>

            <Text
              style={[
                styles.navLabel,
                activeTab === tab.name && styles.activeNavLabel,
              ]}
            >
              {tab.name}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 25,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    fontSize: 23,
    fontWeight: '900',
    color: COLORS.dark,
    letterSpacing: 0.5,
  },
  brandAccent: {
    color: COLORS.purple,
  },
  tagline: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 3,
  },
  profile: {
    width: 45,
    height: 45,
    borderRadius: 16,
    backgroundColor: '#EAE4FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileIcon: {
    fontSize: 22,
  },
  welcome: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 28,
    marginBottom: 19,
  },
  greeting: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.dark,
  },
  welcomeText: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
  },
  sunIcon: {
    fontSize: 27,
  },
  salesCard: {
    backgroundColor: COLORS.purple,
    borderRadius: 24,
    padding: 21,
    shadowColor: COLORS.purple,
    shadowOpacity: 0.23,
    shadowRadius: 14,
    elevation: 7,
  },
  salesTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  salesLabel: {
    color: '#E5DCFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  salesAmount: {
    color: COLORS.white,
    fontSize: 32,
    fontWeight: '900',
    marginTop: 9,
  },
  growthBadge: {
    backgroundColor: '#FFFFFF30',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  growthText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 12,
  },
  salesDivider: {
    height: 1,
    backgroundColor: '#FFFFFF40',
    marginVertical: 19,
  },
  salesBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  salesSmallLabel: {
    color: '#E5DCFF',
    fontSize: 11,
  },
  salesSmallValue: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 6,
  },
  financeRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 15,
  },
  financeCard: {
    flex: 1,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
  },
  financeIcon: {
    fontSize: 22,
  },
  financeLabel: {
    fontSize: 11,
    marginTop: 9,
  },
  expenseAmount: {
    color: '#E58A45',
    fontSize: 19,
    fontWeight: '900',
    marginTop: 5,
  },
  netAmount: {
    fontSize: 19,
    fontWeight: '900',
    marginTop: 5,
  },
  financeHint: {
    fontSize: 10,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 14,
  },
  sectionTitle: {
    color: COLORS.dark,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionHint: {
    color: COLORS.muted,
    fontSize: 10,
  },
  shortcutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  shortcutCard: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: 19,
    padding: 15,
    minHeight: 130,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  shortcutIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutEmoji: {
    fontSize: 22,
  },
  shortcutTitle: {
    color: COLORS.dark,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 12,
  },
  shortcutArrow: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 5,
  },
  voiceCard: {
    backgroundColor: '#EDE8FF',
    borderRadius: 22,
    padding: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  voiceTextArea: {
    flex: 1,
    paddingRight: 10,
  },
  voiceTitle: {
    color: COLORS.purple,
    fontWeight: '900',
    fontSize: 15,
  },
  voiceDescription: {
    color: '#625A80',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 6,
  },
  voiceExample: {
    color: COLORS.purple,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 9,
  },
  micButton: {
    width: 61,
    height: 61,
    backgroundColor: COLORS.purple,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  micIcon: {
    fontSize: 29,
  },
  stockCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stockIcon: {
    width: 46,
    height: 46,
    backgroundColor: '#FFF0D9',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockTitle: {
    fontWeight: '800',
    fontSize: 13,
    color: COLORS.dark,
  },
  stockDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  stockArrow: {
    color: COLORS.orange,
    fontSize: 27,
  },
  seeAll: {
    color: COLORS.purple,
    fontWeight: '700',
    fontSize: 11,
  },
  transaction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: 16,
    marginBottom: 9,
    gap: 12,
  },
  transactionIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionName: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.dark,
  },
  transactionTime: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  transactionAmount: {
    color: COLORS.teal,
    fontSize: 12,
    fontWeight: '800',
  },
  footer: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 20,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingTop: 11,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: '#EEEEF4',
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  navIcon: {
    fontSize: 20,
    opacity: 0.65,
  },
  activeNavIcon: {
    opacity: 1,
    transform: [{ scale: 1.12 }],
  },
  navLabel: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },
  activeNavLabel: {
    color: COLORS.purple,
    fontWeight: '900',
  },
});
