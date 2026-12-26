
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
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

type Customer = {
  id: string;
  name: string;
  phone: string;
};

type Message = {
  id: string;
  text: string;
  sender: 'user' | 'assistant';
};

const QUICK_QUESTIONS = [
  'How can I increase my sales?',
  'Give me 5 business ideas',
  'Show my business performance',
  'Which products need restocking?',
  'How can I attract more customers?',
  'Where am I spending the most?',
];

export default function ChatScreen() {
  const { colors } = useAppTheme();

  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Hello! 👋 Welcome to VYAPAR VOICE!\n\nI am your business companion. You can ask me about sales, expenses, inventory, customers, marketing ideas or ways to grow your shop.\n\nTell me what is happening in your business. Let’s work on it together! 😊',
    },
  ]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadBusinessData() {
        try {
          const [
            savedProducts,
            savedSales,
            savedExpenses,
            savedCustomers,
          ] = await Promise.all([
            getData<Product[]>('products', []),
            getData<Sale[]>('sales', []),
            getData<Expense[]>('expenses', []),
            getData<Customer[]>('customers', []),
          ]);

          if (active) {
            setProducts(savedProducts);
            setSales(savedSales);
            setExpenses(savedExpenses);
            setCustomers(savedCustomers);
          }
        } catch (error) {
          console.error('Chat data loading error:', error);
        } finally {
          if (active) setLoading(false);
        }
      }

      loadBusinessData();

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

  const lowStock = products.filter(
    (product) => Number(product.quantity) <= 5
  );

  const productSales: Record<string, number> = {};

  sales.forEach((sale) => {
    const name = sale.name.trim();

    productSales[name] =
      (productSales[name] || 0) + Number(sale.quantity || 0);
  });

  const bestSeller = Object.entries(productSales).sort(
    (a, b) => b[1] - a[1]
  )[0];

  const categoryExpenses: Record<string, number> = {};

  expenses.forEach((expense) => {
    const category = expense.category || 'Other';

    categoryExpenses[category] =
      (categoryExpenses[category] || 0) +
      Number(expense.amount || 0);
  });

  const highestExpense = Object.entries(categoryExpenses).sort(
    (a, b) => b[1] - a[1]
  )[0];

  const currency = (amount: number) =>
    `₹${amount.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`;

  function containsAny(text: string, words: string[]) {
    return words.some((word) => text.includes(word));
  }

  function generateAnswer(question: string): string {
    const q = question.toLowerCase().trim();

    const isGreeting = /^(hi|hello|hey|hii|good morning|good evening|good afternoon)[!. ]*$/.test(q);

    if (isGreeting) {
      return 'Hello! 😊 What is happening in your business today? Are you looking for ways to increase sales, manage expenses or attract more customers?';
    }

    if (containsAny(q, ['thank you', 'thanks', 'thank u'])) {
      return 'You are very welcome! 😊 I am here whenever you need help with your business. Keep growing!';
    }

    if (containsAny(q, ['who are you', 'what can you do', 'help me'])) {
      return 'I am VYAPAR VOICE, your business assistant! ✨\n\nI can help you with:\n\n• Sales and revenue analysis\n• Inventory and stock management\n• Expense tracking\n• Customer management\n• Marketing and promotions\n• Business growth ideas\n• Everyday shop problems\n\nAsk me anything related to your business!';
    }

    // Business growth and marketing advice
    if (
      containsAny(q, [
        'increase sales',
        'improve sales',
        'grow my business',
        'grow business',
        'business ideas',
        'marketing ideas',
        'attract more customers',
        'get more customers',
        'more customers',
        'promote my shop',
        'promotion ideas',
        'business growth',
        'slow sales',
        'sales are low',
        'customers are not coming',
        'no customers',
      ])
    ) {
      return 'Absolutely! Here are some practical ideas you can try in your shop. 🚀\n\n1. **Create small offers:** Offer discounts on selected products or a limited-time deal.\n\n2. **Bundle products:** Sell two related products together at an attractive price.\n\n3. **Use WhatsApp:** Share new arrivals, offers and product photos with interested customers.\n\n4. **Reward regular customers:** Give a small discount or reward after repeat purchases.\n\n5. **Improve visibility:** Keep popular products near the entrance and make your shop look welcoming.\n\n6. **Ask customers:** Find out what products they want but cannot currently find in your shop.\n\nMy suggestion: Start with one or two ideas, observe the response and continue with what works best.\n\nWhat type of shop do you run? I can suggest more targeted ideas.';
    }

    // Business performance
    if (
      containsAny(q, [
        'business performance',
        'business overview',
        'how is my business',
        'summary',
        'overall business',
        'business status',
      ])
    ) {
      return `Here is your current business overview. 📊\n\n💰 Recorded Revenue: ${currency(totalRevenue)}\n\n💸 Recorded Expenses: ${currency(totalExpenses)}\n\n📈 Net Balance: ${currency(netBalance)}\n\n🧾 Recorded Orders: ${sales.length}\n\n📦 Products: ${products.length}\n\n⚠️ Low-stock Products: ${lowStock.length}\n\n👥 Saved Customers: ${customers.length}\n\nThese figures come from your saved app records. Net balance is revenue minus recorded expenses, not necessarily accounting profit.`;
    }

    // Profit and balance
    if (
      containsAny(q, ['profit', 'net balance', 'balance', 'making money'])
    ) {
      return `Based on your saved records:\n\n💰 Revenue: ${currency(totalRevenue)}\n\n💸 Expenses: ${currency(totalExpenses)}\n\n📊 Net Balance: ${currency(netBalance)}\n\n${netBalance > 0 ? 'Your recorded revenue is higher than your recorded expenses.' : netBalance < 0 ? 'Your recorded expenses are currently higher than your recorded revenue. Review your spending and sales activity.' : 'Your recorded revenue and expenses are currently equal.'}\n\nImportant: This is a basic calculation. It does not include unrecorded costs, taxes or other accounting adjustments.`;
    }

    // Expense analysis
    if (
      containsAny(q, [
        'expense',
        'expenses',
        'spending',
        'spend',
        'costs',
        'where is my money going',
      ])
    ) {
      if (expenses.length === 0) {
        return 'You have not recorded any expenses yet.\n\nStart adding expenses in the Expenses section. You can track rent, electricity, transport, salaries and other business costs.\n\nOnce you add them, I can help you understand your spending.';
      }

      const breakdown = Object.entries(categoryExpenses)
        .sort((a, b) => b[1] - a[1])
        .map(([category, amount]) => `• ${category}: ${currency(amount)}`)
        .join('\n');

      return `Here is your expense analysis. 💸\n\nTotal recorded expenses: ${currency(totalExpenses)}\n\nCategory-wise spending:\n${breakdown}\n\n${highestExpense ? `Your highest expense category is ${highestExpense[0]}. Consider reviewing these costs to find possible savings.` : ''}`;
    }

    // Low stock and inventory
    if (
      containsAny(q, [
        'low stock',
        'restock',
        'out of stock',
        'inventory',
        'stock',
        'products remaining',
        'products left',
      ])
    ) {
      if (products.length === 0) {
        return 'Your inventory is currently empty. Add products in the Stock section to start managing your inventory.';
      }

      if (lowStock.length === 0) {
        return `You currently have ${products.length} products in your inventory. None have 5 or fewer units remaining.\n\nKeep checking your stock regularly so popular products do not run out.`;
      }

      const names = lowStock
        .map((product) => `• ${product.name}: ${product.quantity} units left`)
        .join('\n');

      return `I found ${lowStock.length} products that need attention. ⚠️\n\n${names}\n\nSuggestion: Check the demand for these products and consider restocking before they run out.`;
    }

    // Best-selling product
    if (
      containsAny(q, [
        'best selling',
        'best seller',
        'best-seller',
        'popular product',
        'top product',
        'most sold',
      ])
    ) {
      if (!bestSeller) {
        return 'No sales have been recorded yet. Once you record some sales, I can identify your best-selling product.';
      }

      return `🏆 Your current best-selling product is ${bestSeller[0]}!\n\nYou have recorded ${bestSeller[1]} units sold.\n\nSuggestion: Keep this product available and consider displaying it prominently in your shop.`;
    }

    // Revenue and sales
    if (
      containsAny(q, [
        'revenue',
        'earning',
        'income',
        'total sales',
        'sales amount',
        'how much sold',
        'sales today',
        'orders',
      ])
    ) {
      return `Here is your recorded sales information. 📈\n\nTotal Revenue: ${currency(totalRevenue)}\n\nTotal Orders: ${sales.length}\n\n${bestSeller ? `Best Seller: ${bestSeller[0]} (${bestSeller[1]} units)` : 'No best-selling product identified yet.'}\n\nThese figures include your saved sales records. They are not a live daily report.`;
    }

    // Customer management
    if (
      containsAny(q, [
        'customer',
        'customers',
        'regular buyers',
        'customer loyalty',
      ])
    ) {
      return `You currently have ${customers.length} customer record(s) saved in VYAPAR VOICE. 👥\n\nHere are some ways to build customer loyalty:\n\n1. Remember regular customers and their preferences.\n2. Share useful offers with interested customers.\n3. Ask for feedback after purchases.\n4. Introduce small rewards for repeat purchases.\n5. Keep popular products available.\n\nCustomer purchase history is not currently tracked in this chat.`;
    }

    // Pricing advice
    if (
      containsAny(q, [
        'pricing',
        'price',
        'too expensive',
        'discount',
        'discounts',
        'cheap',
        'selling price',
      ])
    ) {
      return 'Here are some practical pricing tips. 💡\n\n1. Check the prices of similar products in nearby shops.\n2. Calculate your purchase cost before deciding your selling price.\n3. Keep a reasonable margin to cover business expenses.\n4. Use limited discounts to attract customers, not permanent discounts on everything.\n5. Try product bundles to increase the average bill.\n\nRemember: Do not reduce prices below your actual costs just to attract customers.';
    }

    // Product count
    if (
      containsAny(q, [
        'how many products',
        'number of products',
        'total products',
        'product count',
      ])
    ) {
      return `You currently have ${products.length} different product(s) saved in your inventory.`;
    }

    // Customer acquisition and retention
    if (
      containsAny(q, [
        'new shop',
        'new business',
        'starting business',
        'start a business',
        'begin business',
        'first customers',
      ])
    ) {
      return 'Starting a business can feel challenging, but you can begin with a simple plan. 😊\n\n1. Understand what local customers need.\n2. Start with products that people regularly buy.\n3. Compare supplier prices before purchasing stock.\n4. Keep your shop clean and easy to navigate.\n5. Tell nearby people about your shop.\n6. Track every sale and expense from the beginning.\n\nStart small, understand customer demand and expand carefully.';
    }

    // Specific recommendation request
    if (
      containsAny(q, [
        'suggest',
        'suggestion',
        'recommend',
        'advice',
        'what should i do',
        'what can i do',
        'any idea',
      ])
    ) {
      const tips: string[] = [];

      if (lowStock.length > 0) {
        tips.push(`Review ${lowStock.length} low-stock products.`);
      }

      if (bestSeller) {
        tips.push(`Keep ${bestSeller[0]} available because it is your current best seller.`);
      }

      if (highestExpense) {
        tips.push(`Review your ${highestExpense[0]} expenses.`);
      }

      if (sales.length === 0) {
        tips.push('Start recording sales to understand your business performance.');
      }

      if (products.length === 0) {
        tips.push('Add your products to the inventory.');
      }

      if (tips.length === 0) {
        tips.push('Try a small customer promotion.');
        tips.push('Ask regular customers what new products they need.');
        tips.push('Track sales and expenses consistently.');
      }

      return `Here are some suggestions based on your business records. 💡\n\n${tips.map((tip, index) => `${index + 1}. ${tip}`).join('\n\n')}\n\nYou can also tell me about a specific problem, and I will help you think through it.`;
    }

    return 'I would love to help you with that! 😊\n\nI can currently answer questions about:\n\n• Sales and revenue\n• Expenses and net balance\n• Inventory and restocking\n• Best-selling products\n• Customers\n• Marketing and business growth\n• Pricing and discounts\n\nFor example, try asking: "My sales are low. What should I do?"\n\nI can also give you general business ideas, even when they are not based on your saved records.';
  }

  function sendMessage(text?: string) {
    const question = (text ?? message).trim();

    if (!question || loading) return;

    const userMessage: Message = {
      id: `${Date.now()}-user`,
      text: question,
      sender: 'user',
    };

    const answer: Message = {
      id: `${Date.now()}-assistant`,
      text: generateAnswer(question),
      sender: 'assistant',
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
      answer,
    ]);

    setMessage('');
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Text style={styles.headerStar}>✦</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Business AI Assistant</Text>
          <Text style={styles.headerSubtitle}>
            Your business companion
          </Text>
        </View>

        <View style={styles.onlineBadge}>
          <View style={styles.onlineDot} />
          <Text style={styles.onlineText}>Ready</Text>
        </View>
      </View>

      <ScrollView
        style={styles.chatArea}
        contentContainerStyle={styles.chatContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.dateLabel}>
          <Text style={[styles.dateText, { color: colors.muted }]}>
            YOUR BUSINESS ASSISTANT
          </Text>
        </View>

        {messages.map((item) => (
          <View
            key={item.id}
            style={[
              styles.messageRow,
              item.sender === 'user'
                ? styles.userRow
                : styles.assistantRow,
            ]}
          >
            {item.sender === 'assistant' && (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>✦</Text>
              </View>
            )}

            <View
              style={[
                styles.messageBubble,
                item.sender === 'user'
                  ? styles.userBubble
                  : [styles.assistantBubble, { backgroundColor: colors.card }],
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  {
                    color:
                      item.sender === 'user' ? '#FFFFFF' : colors.text,
                  },
                ]}
              >
                {item.text}
              </Text>
            </View>
          </View>
        ))}

        {loading && (
          <ActivityIndicator
            color="#7653D6"
            style={{ marginVertical: 20 }}
          />
        )}

        {messages.length === 1 && !loading && (
          <View style={styles.suggestionsContainer}>
            <Text style={[styles.suggestionHeading, { color: colors.text }]}>
              Try asking
            </Text>

            {QUICK_QUESTIONS.map((question) => (
              <Pressable
                key={question}
                onPress={() => sendMessage(question)}
                style={[
                  styles.questionButton,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={styles.questionIcon}>✦</Text>
                <Text style={[styles.questionText, { color: colors.text }]}>
                  {question}
                </Text>
                <Text style={styles.questionArrow}>›</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
          },
        ]}
      >
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="Ask about your business..."
          placeholderTextColor={colors.muted}
          value={message}
          onChangeText={setMessage}
          onSubmitEditing={() => sendMessage()}
          returnKeyType="send"
          editable={!loading}
        />

        <Pressable
          onPress={() => sendMessage()}
          disabled={!message.trim() || loading}
          style={[
            styles.sendButton,
            (!message.trim() || loading) && styles.sendDisabled,
          ]}
        >
          <Text style={styles.sendIcon}>➤</Text>
        </Pressable>
      </View>

      <Text style={[styles.footer, { color: colors.muted }]}>
        VYAPAR VOICE • Your Business, Your Voice
      </Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    backgroundColor: '#7653D6',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: '#9277E8',
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerStar: { color: '#FFE59A', fontSize: 26 },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: 'bold' },
  headerSubtitle: { color: '#E8DEFF', fontSize: 12, marginTop: 4 },

  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6344BB',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },

  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: '#7BE4A4',
    marginRight: 6,
  },

  onlineText: { color: '#FFFFFF', fontSize: 11 },

  chatArea: { flex: 1 },
  chatContent: { padding: 18, paddingBottom: 25 },

  dateLabel: { alignItems: 'center', marginBottom: 22 },
  dateText: { fontSize: 10, letterSpacing: 1.5, fontWeight: 'bold' },

  messageRow: {
    flexDirection: 'row',
    marginBottom: 17,
    alignItems: 'flex-end',
  },

  userRow: { justifyContent: 'flex-end' },
  assistantRow: { justifyContent: 'flex-start' },

  avatar: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: '#7653D6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },

  avatarText: { color: '#FFE59A', fontSize: 20 },

  messageBubble: {
    maxWidth: '82%',
    padding: 14,
    borderRadius: 18,
  },

  userBubble: {
    backgroundColor: '#7653D6',
    borderBottomRightRadius: 5,
  },

  assistantBubble: {
    borderBottomLeftRadius: 5,
    elevation: 1,
  },

  messageText: { fontSize: 14, lineHeight: 21 },

  suggestionsContainer: { marginTop: 15 },
  suggestionHeading: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 12,
  },

  questionButton: {
    borderWidth: 1,
    padding: 13,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  questionIcon: { color: '#7653D6', fontSize: 17, marginRight: 10 },
  questionText: { fontSize: 13, flex: 1 },
  questionArrow: { color: '#7653D6', fontSize: 22 },

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1,
  },

  input: {
    flex: 1,
    minHeight: 46,
    fontSize: 14,
    paddingHorizontal: 14,
  },

  sendButton: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: '#7653D6',
    justifyContent: 'center',
    alignItems: 'center',
  },

  sendDisabled: { opacity: 0.4 },
  sendIcon: { color: '#FFFFFF', fontSize: 21 },

  footer: {
    textAlign: 'center',
    fontSize: 10,
    paddingBottom: 8,
  },
});
