
import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getData, saveData } from '../components/storage';
import { useAppTheme } from '../components/theme-context';

type Expense = {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
};

const categories = [
  'Rent',
  'Electricity',
  'Transport',
  'Salary',
  'Stock',
  'Other',
];

export default function ExpensesScreen() {
  const { darkMode, colors } = useAppTheme();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Other');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function loadExpenses() {
      try {
        const saved = await getData<Expense[]>('expenses', []);
        setExpenses(saved);
      } catch {
        setMessage('Could not load expenses.');
      } finally {
        setLoading(false);
      }
    }

    loadExpenses();
  }, []);

  const totalExpenses = expenses.reduce(
    (total, item) => total + item.amount,
    0
  );

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return expenses;

    return expenses.filter(item =>
      item.title.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query)
    );
  }, [expenses, search]);

  const categoryTotals = useMemo(() => {
    return categories
      .map(item => ({
        name: item,
        total: expenses
          .filter(expense => expense.category === item)
          .reduce((sum, expense) => sum + expense.amount, 0),
      }))
      .filter(item => item.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [expenses]);

  function formatMoney(value: number) {
    return `₹${value.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`;
  }

  async function saveExpense() {
    const cleanTitle = title.trim();
    const numericAmount = Number(amount);

    if (!cleanTitle) {
      setMessage('Please enter an expense name.');
      return;
    }

    if (
      !amount.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      setMessage('Please enter a valid amount greater than zero.');
      return;
    }

    setSaving(true);
    setMessage('');

    const existingExpense = expenses.find(
      item => item.id === editingId
    );

    const expense: Expense = {
      id: editingId || Date.now().toString(),
      title: cleanTitle,
      category,
      amount: numericAmount,
      date: existingExpense?.date || new Date().toLocaleDateString(),
    };

    const updated = editingId
      ? expenses.map(item =>
          item.id === editingId ? expense : item
        )
      : [expense, ...expenses];

    try {
      await saveData('expenses', updated);
      setExpenses(updated);
      resetForm();
      setMessage(editingId ? 'Expense updated successfully.' : 'Expense added successfully.');
    } catch {
      setMessage('Could not save the expense. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function editExpense(item: Expense) {
    setTitle(item.title);
    setAmount(String(item.amount));
    setCategory(item.category);
    setEditingId(item.id);
    setMessage('Editing expense. Update the details below.');
  }

  function resetForm() {
    setTitle('');
    setAmount('');
    setCategory('Other');
    setEditingId(null);
  }

  async function deleteExpense(id: string) {
    const updated = expenses.filter(item => item.id !== id);

    try {
      await saveData('expenses', updated);
      setExpenses(updated);

      if (editingId === id) {
        resetForm();
      }

      setMessage('Expense deleted successfully.');
    } catch {
      setMessage('Could not delete the expense. Please try again.');
    }
  }

  const cardColor = colors.card;
  const textColor = colors.text;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={[styles.heading, { color: textColor }]}>
          Expenses
        </Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          Keep track of your business spending
        </Text>
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryTop}>
          <Text style={styles.summaryLabel}>TOTAL EXPENSES</Text>
          <Text style={styles.summaryIcon}>💸</Text>
        </View>

        <Text style={styles.total}>
          {formatMoney(totalExpenses)}
        </Text>

        <Text style={styles.summaryHint}>
          {expenses.length} recorded expense{expenses.length === 1 ? '' : 's'}
        </Text>
      </View>

      <View style={[styles.formCard, { backgroundColor: cardColor }]}>
        <Text style={[styles.sectionTitle, { color: textColor }]}>
          {editingId ? 'Edit Expense' : 'Add New Expense'}
        </Text>

        <Text style={[styles.label, { color: colors.muted }]}>
          Expense name
        </Text>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Shop electricity bill"
          placeholderTextColor={colors.muted}
          style={[
            styles.input,
            {
              backgroundColor: colors.background,
              color: textColor,
              borderColor: colors.border,
            },
          ]}
        />

        <Text style={[styles.label, { color: colors.muted }]}>
          Amount (₹)
        </Text>

        <TextInput
          value={amount}
          onChangeText={setAmount}
          placeholder="Enter amount"
          placeholderTextColor={colors.muted}
          keyboardType="decimal-pad"
          style={[
            styles.input,
            {
              backgroundColor: colors.background,
              color: textColor,
              borderColor: colors.border,
            },
          ]}
        />

        <Text style={[styles.label, { color: colors.muted }]}>
          Category
        </Text>

        <View style={styles.categoryContainer}>
          {categories.map(item => (
            <Pressable
              key={item}
              onPress={() => setCategory(item)}
              style={[
                styles.category,
                {
                  backgroundColor:
                    category === item ? '#7655D9' : colors.background,
                  borderColor:
                    category === item ? '#7655D9' : colors.border,
                },
              ]}
            >
              <Text
                style={{
                  color: category === item ? '#FFFFFF' : textColor,
                  fontWeight: '600',
                }}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={[styles.addButton, saving && { opacity: 0.6 }]}
          onPress={saveExpense}
          disabled={saving}
        >
          <Text style={styles.addButtonText}>
            {saving
              ? 'Saving...'
              : editingId
                ? 'Save Changes'
                : '+ Add Expense'}
          </Text>
        </Pressable>

        {editingId && (
          <Pressable style={styles.cancelButton} onPress={() => {
            resetForm();
            setMessage('Editing cancelled.');
          }}>
            <Text style={[styles.cancelText, { color: colors.muted }]}>
              Cancel Editing
            </Text>
          </Pressable>
        )}

        {!!message && (
          <Text style={styles.message}>{message}</Text>
        )}
      </View>

      {categoryTotals.length > 0 && (
        <View style={styles.categorySection}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            Spending by Category
          </Text>

          {categoryTotals.map(item => {
            const percentage = totalExpenses > 0
              ? (item.total / totalExpenses) * 100
              : 0;

            return (
              <View
                key={item.name}
                style={[styles.categoryCard, { backgroundColor: cardColor }]}
              >
                <View style={styles.categoryRow}>
                  <Text style={[styles.categoryName, { color: textColor }]}>
                    {item.name}
                  </Text>
                  <Text style={styles.categoryAmount}>
                    {formatMoney(item.total)}
                  </Text>
                </View>

                <View style={[styles.progressTrack, {
                  backgroundColor: colors.border,
                }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${percentage}%` },
                    ]}
                  />
                </View>
                <Text style={[styles.percentage, { color: colors.muted }]}>
                  {percentage.toFixed(1)}% of total spending
                </Text>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.listHeader}>
        <Text style={[styles.sectionTitle, { color: textColor }]}>
          Recent Expenses
        </Text>
        <Text style={{ color: colors.muted }}>
          {filteredExpenses.length} records
        </Text>
      </View>

      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search expenses or categories..."
        placeholderTextColor={colors.muted}
        style={[
          styles.input,
          styles.searchInput,
          {
            backgroundColor: cardColor,
            color: textColor,
            borderColor: colors.border,
          },
        ]}
      />

      {loading ? (
        <Text style={{ color: colors.muted }}>Loading expenses...</Text>
      ) : filteredExpenses.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: cardColor }]}>
          <Text style={styles.emptyIcon}>🧾</Text>
          <Text style={[styles.emptyTitle, { color: textColor }]}>
            {search ? 'No matching expenses' : 'No expenses yet'}
          </Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            {search
              ? 'Try another search term.'
              : 'Add your first business expense above.'}
          </Text>
        </View>
      ) : (
        filteredExpenses.map(item => (
          <View
            key={item.id}
            style={[styles.expenseCard, { backgroundColor: cardColor }]}
          >
            <View style={styles.expenseInfo}>
              <Text style={[styles.expenseTitle, { color: textColor }]}>
                {item.title}
              </Text>
              <Text style={[styles.expenseMeta, { color: colors.muted }]}>
                {item.category} • {item.date}
              </Text>
            </View>

            <View style={styles.expenseRight}>
              <Text style={styles.expenseAmount}>
                -{formatMoney(item.amount)}
              </Text>

              <View style={styles.actionRow}>
                <Pressable onPress={() => editExpense(item)}>
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>

                <Pressable onPress={() => deleteExpense(item.id)}>
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 45,
  },
  header: {
    marginTop: 12,
    marginBottom: 22,
  },
  heading: {
    fontSize: 29,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 5,
  },
  summary: {
    backgroundColor: '#7655D9',
    borderRadius: 22,
    padding: 23,
    marginBottom: 24,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: '#E5DFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  summaryIcon: {
    fontSize: 27,
  },
  total: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 15,
  },
  summaryHint: {
    color: '#E5DFFF',
    marginTop: 5,
    fontSize: 13,
  },
  formCard: {
    borderRadius: 20,
    padding: 19,
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 17,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  category: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  addButton: {
    backgroundColor: '#7655D9',
    borderRadius: 13,
    padding: 15,
    alignItems: 'center',
    marginTop: 22,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  cancelButton: {
    alignItems: 'center',
    padding: 12,
  },
  cancelText: {
    fontWeight: '700',
  },
  message: {
    color: '#7655D9',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
    textAlign: 'center',
  },
  categorySection: {
    marginBottom: 25,
    gap: 10,
  },
  categoryCard: {
    borderRadius: 14,
    padding: 14,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  categoryName: {
    fontWeight: '700',
  },
  categoryAmount: {
    color: '#7655D9',
    fontWeight: '800',
  },
  progressTrack: {
    height: 7,
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: 7,
    backgroundColor: '#7655D9',
    borderRadius: 10,
  },
  percentage: {
    fontSize: 11,
    marginTop: 6,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  searchInput: {
    marginBottom: 14,
  },
  expenseCard: {
    borderRadius: 15,
    padding: 16,
    marginBottom: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  expenseInfo: {
    flex: 1,
    marginRight: 8,
  },
  expenseTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  expenseMeta: {
    fontSize: 12,
    marginTop: 6,
  },
  expenseRight: {
    alignItems: 'flex-end',
  },
  expenseAmount: {
    color: '#E35C66',
    fontSize: 16,
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 8,
  },
  editText: {
    color: '#7655D9',
    fontSize: 12,
    fontWeight: '700',
  },
  deleteText: {
    color: '#E35C66',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: 18,
    padding: 30,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 35,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 13,
    marginTop: 6,
  },
});
