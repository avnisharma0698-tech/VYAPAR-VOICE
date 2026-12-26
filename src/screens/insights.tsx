
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';
import { getData } from '../components/storage';
import { useAppTheme } from '../components/theme-context';

type Product = {
  id: string;
  name: string;
  quantity: number;
  price: number;
};

type Sale = {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  time: string;
};

type Expense = {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
};

export default function InsightsScreen() {
  const { colors } = useAppTheme();
  const navigation = useNavigation<any>();

  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBusinessData() {
      try {
        const [savedProducts, savedSales, savedExpenses] =
          await Promise.all([
            getData<Product[]>('products', []),
            getData<Sale[]>('sales', []),
            getData<Expense[]>('expenses', []),
          ]);

        setProducts(savedProducts);
        setSales(savedSales);
        setExpenses(savedExpenses);
      } catch (error) {
        console.error('Error loading AI insights:', error);
      } finally {
        setLoading(false);
      }
    }

    loadBusinessData();
  }, []);

  const formatCurrency = (amount: number) =>
    `₹${amount.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`;

  const totalRevenue = sales.reduce(
    (total, sale) => total + Number(sale.amount || 0),
    0
  );

  const totalExpenses = expenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0
  );

  const netBalance = totalRevenue - totalExpenses;
  const totalOrders = sales.length;

  const lowStockProducts = products.filter(
    (product) => Number(product.quantity) <= 5
  );

  const productSales: Record<string, number> = {};

  sales.forEach((sale) => {
    const name = sale.name.trim();

    productSales[name] =
      (productSales[name] || 0) + Number(sale.quantity || 0);
  });

  const bestSellingProduct = Object.entries(productSales).sort(
    (a, b) => b[1] - a[1]
  )[0];

  const categoryExpenses: Record<string, number> = {};

  expenses.forEach((expense) => {
    const category = expense.category || 'Other';

    categoryExpenses[category] =
      (categoryExpenses[category] || 0) +
      Number(expense.amount || 0);
  });

  const expenseBreakdown = Object.entries(categoryExpenses).sort(
    (a, b) => b[1] - a[1]
  );

  const highestExpenseCategory = expenseBreakdown[0];

  const suggestions = [
    {
      icon: '📈',
      title: 'Sales Performance',
      description: bestSellingProduct
        ? `${bestSellingProduct[0]} is your best-selling product with ${bestSellingProduct[1]} units sold. Keep sufficient stock available.`
        : 'Start recording sales to discover which products your customers prefer.',
    },
    {
      icon: '📦',
      title: 'Inventory Management',
      description:
        lowStockProducts.length > 0
          ? `${lowStockProducts.length} product(s) have 5 or fewer units. Check demand and restock before they run out.`
          : products.length > 0
          ? 'No products are currently below the low-stock limit. Continue monitoring your inventory.'
          : 'Add products to your inventory to receive stock management suggestions.',
    },
    {
      icon: '💰',
      title: 'Expense Control',
      description: highestExpenseCategory
        ? `${highestExpenseCategory[0]} is your highest recorded expense category at ${formatCurrency(highestExpenseCategory[1])}. Review whether these costs can be reduced.`
        : 'Start recording business expenses to understand where your money is going.',
    },
    {
      icon: '💡',
      title: 'Business Growth',
      description:
        totalRevenue > 0
          ? `You have recorded ${formatCurrency(totalRevenue)} in sales. Try customer offers, repeat-purchase discounts and local promotions to attract more buyers.`
          : 'Start recording sales to track your business growth and identify opportunities.',
    },
  ];

  return (
    <ScrollView
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.tag}>VYAPAR VOICE / INTELLIGENCE</Text>

      <Text style={[styles.title, { color: colors.text }]}>
        AI Insights
      </Text>

      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Understand your business performance at a glance.
      </Text>

      <View style={styles.hero}>
        <Text style={styles.heroIcon}>✦</Text>

        <Text style={styles.heroTitle}>
          Your Business Overview
        </Text>

        <Text style={styles.heroText}>
          Explore your sales, expenses, inventory and business
          performance using your saved records.
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#7653D6"
          style={{ marginVertical: 30 }}
        />
      ) : (
        <>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Performance Summary
          </Text>

          <View style={styles.grid}>
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={styles.cardIcon}>₹</Text>
              <Text style={[styles.cardValue, { color: colors.text }]}>
                {formatCurrency(totalRevenue)}
              </Text>
              <Text style={[styles.cardLabel, { color: colors.muted }]}>
                Total Revenue
              </Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={styles.cardIcon}>↘</Text>
              <Text style={[styles.cardValue, { color: colors.text }]}>
                {formatCurrency(totalExpenses)}
              </Text>
              <Text style={[styles.cardLabel, { color: colors.muted }]}>
                Total Expenses
              </Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={styles.cardIcon}>💹</Text>
              <Text
                style={[
                  styles.cardValue,
                  { color: netBalance >= 0 ? '#159B70' : '#E05252' },
                ]}
              >
                {formatCurrency(netBalance)}
              </Text>
              <Text style={[styles.cardLabel, { color: colors.muted }]}>
                Net Balance
              </Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={styles.cardIcon}>↗</Text>
              <Text style={[styles.cardValue, { color: colors.text }]}>
                {totalOrders}
              </Text>
              <Text style={[styles.cardLabel, { color: colors.muted }]}>
                Total Orders
              </Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={styles.cardIcon}>📦</Text>
              <Text style={[styles.cardValue, { color: colors.text }]}>
                {products.length}
              </Text>
              <Text style={[styles.cardLabel, { color: colors.muted }]}>
                Total Products
              </Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={styles.cardIcon}>⚠</Text>
              <Text style={[styles.cardValue, { color: colors.text }]}>
                {lowStockProducts.length}
              </Text>
              <Text style={[styles.cardLabel, { color: colors.muted }]}>
                Low Stock Items
              </Text>
            </View>
          </View>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Best-Selling Product
          </Text>

          <View style={[styles.bestCard, { backgroundColor: colors.card }]}>
            <Text style={styles.bestIcon}>🏆</Text>

            <View style={{ flex: 1 }}>
              <Text style={[styles.bestTitle, { color: colors.text }]}>
                {bestSellingProduct
                  ? bestSellingProduct[0]
                  : 'No sales recorded yet'}
              </Text>

              <Text style={[styles.bestText, { color: colors.muted }]}>
                {bestSellingProduct
                  ? `${bestSellingProduct[1]} units sold`
                  : 'Record sales to identify your best seller.'}
              </Text>
            </View>
          </View>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Expense Analysis
          </Text>

          {expenseBreakdown.length > 0 ? (
            expenseBreakdown.map(([category, amount]) => (
              <View
                key={category}
                style={[
                  styles.expenseItem,
                  { backgroundColor: colors.card },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.expenseName, { color: colors.text }]}>
                    {category}
                  </Text>

                  <View style={styles.barBackground}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${
                            totalExpenses > 0
                              ? (amount / totalExpenses) * 100
                              : 0
                          }%`,
                        },
                      ]}
                    />
                  </View>
                </View>

                <Text style={styles.expenseAmount}>
                  {formatCurrency(amount)}
                </Text>
              </View>
            ))
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                No expenses recorded yet. Add expenses to see your
                category-wise spending analysis.
              </Text>
            </View>
          )}

          <Pressable
            onPress={() => navigation.navigate('Expenses')}
            style={styles.expenseButton}
          >
            <Text style={styles.expenseButtonText}>
              Manage Expenses →
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Chat')}
            style={styles.chatButton}
          >
            <Text style={styles.chatButtonIcon}>✦</Text>

            <View style={{ flex: 1 }}>
              <Text style={styles.chatButtonTitle}>
                Ask Your AI Assistant
              </Text>
              <Text style={styles.chatButtonText}>
                Have a business question? Let's talk.
              </Text>
            </View>

            <Text style={styles.chatButtonArrow}>›</Text>
          </Pressable>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Business Suggestions
          </Text>

          {suggestions.map((item) => (
            <View
              key={item.title}
              style={[
                styles.suggestion,
                { backgroundColor: colors.card },
              ]}
            >
              <Text style={styles.suggestionIcon}>{item.icon}</Text>

              <View style={styles.suggestionInfo}>
                <Text
                  style={[
                    styles.suggestionTitle,
                    { color: colors.text },
                  ]}
                >
                  {item.title}
                </Text>

                <Text
                  style={[
                    styles.suggestionText,
                    { color: colors.muted },
                  ]}
                >
                  {item.description}
                </Text>
              </View>
            </View>
          ))}

          {lowStockProducts.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Products Needing Attention
              </Text>

              {lowStockProducts.map((product) => (
                <View
                  key={product.id}
                  style={[
                    styles.stockItem,
                    { backgroundColor: colors.card },
                  ]}
                >
                  <Text style={[styles.stockName, { color: colors.text }]}>
                    {product.name}
                  </Text>

                  <Text style={styles.stockQuantity}>
                    {product.quantity} left
                  </Text>
                </View>
              ))}
            </>
          )}
        </>
      )}

      <Text style={[styles.note, { color: colors.muted }]}>
        Note: These insights and suggestions are generated using
        rule-based analysis of your saved business records. Net
        balance is revenue minus recorded expenses; it is not
        necessarily accounting profit. Live AI-powered analysis
        is a future enhancement.
      </Text>

      <Text style={[styles.footer, { color: colors.muted }]}>
        VYAPAR VOICE • Your Business, Your Voice
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, paddingTop: 65, paddingBottom: 40 },

  tag: {
    color: '#7653D6',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 2,
  },

  title: { fontSize: 30, fontWeight: 'bold', marginTop: 12 },
  subtitle: { fontSize: 15, marginTop: 8, marginBottom: 25 },

  hero: {
    backgroundColor: '#7653D6',
    padding: 23,
    borderRadius: 22,
    marginBottom: 28,
  },

  heroIcon: { color: '#FFE59A', fontSize: 30 },
  heroTitle: {
    color: 'white',
    fontSize: 21,
    fontWeight: 'bold',
    marginTop: 12,
  },
  heroText: {
    color: '#E8DEFF',
    fontSize: 14,
    marginTop: 8,
    lineHeight: 21,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 15,
    marginTop: 5,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 28,
  },

  card: {
    width: '48%',
    padding: 18,
    borderRadius: 17,
    marginBottom: 12,
  },

  cardIcon: { color: '#7653D6', fontSize: 22, fontWeight: 'bold' },
  cardValue: { fontSize: 21, fontWeight: 'bold', marginTop: 12 },
  cardLabel: { fontSize: 12, marginTop: 5 },

  bestCard: {
    padding: 18,
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },

  bestIcon: { fontSize: 30, marginRight: 15 },
  bestTitle: { fontSize: 16, fontWeight: 'bold' },
  bestText: { fontSize: 13, marginTop: 5 },

  expenseItem: {
    padding: 16,
    borderRadius: 15,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },

  expenseName: { fontSize: 14, fontWeight: 'bold', marginBottom: 10 },
  expenseAmount: {
    color: '#7653D6',
    fontSize: 13,
    fontWeight: 'bold',
  },

  barBackground: {
    height: 7,
    backgroundColor: '#E9E5F4',
    borderRadius: 10,
    overflow: 'hidden',
  },

  barFill: {
    height: 7,
    backgroundColor: '#7653D6',
    borderRadius: 10,
  },

  emptyCard: {
    padding: 18,
    borderRadius: 15,
    marginBottom: 12,
  },

  emptyText: { fontSize: 13, lineHeight: 20 },

  expenseButton: {
    backgroundColor: '#F0EAFE',
    padding: 15,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 25,
  },

  expenseButtonText: {
    color: '#7653D6',
    fontSize: 14,
    fontWeight: 'bold',
  },

  chatButton: {
    backgroundColor: '#7653D6',
    padding: 18,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
  },

  chatButtonIcon: {
    color: '#FFE59A',
    fontSize: 28,
    marginRight: 13,
  },

  chatButtonTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  chatButtonText: {
    color: '#E8DEFF',
    fontSize: 12,
    marginTop: 5,
  },

  chatButtonArrow: { color: '#FFFFFF', fontSize: 28 },

  suggestion: {
    padding: 17,
    borderRadius: 16,
    flexDirection: 'row',
    marginBottom: 12,
  },

  suggestionIcon: { fontSize: 25, marginRight: 13 },
  suggestionInfo: { flex: 1 },
  suggestionTitle: { fontSize: 15, fontWeight: 'bold' },
  suggestionText: { fontSize: 13, lineHeight: 20, marginTop: 6 },

  stockItem: {
    padding: 16,
    borderRadius: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  stockName: { fontSize: 14, fontWeight: '600', flex: 1 },
  stockQuantity: { color: '#E58A32', fontSize: 13, fontWeight: 'bold' },

  note: { fontSize: 12, lineHeight: 19, marginTop: 15 },
  footer: { textAlign: 'center', fontSize: 11, marginTop: 25 },
});
