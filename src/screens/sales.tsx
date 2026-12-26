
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

export default function SalesScreen() {
  const { colors } = useAppTheme();

  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [savedProducts, savedSales] = await Promise.all([
          getData<Product[]>('products', []),
          getData<Sale[]>('sales', []),
        ]);

        if (active) {
          setProducts(savedProducts);
          setSales(savedSales);
        }
      } catch {
        if (active) setMessage('Could not load sales data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, []);

  const selectedProduct = products.find(
    (item) =>
      item.name.trim().toLowerCase() ===
      productName.trim().toLowerCase()
  );

  const qty = Number(quantity);

  const billTotal =
    selectedProduct && Number.isInteger(qty) && qty > 0
      ? selectedProduct.price * qty
      : 0;

  const totalRevenue = sales.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const totalItemsSold = sales.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const suggestions = useMemo(() => {
    const query = productName.trim().toLowerCase();

    if (!query || selectedProduct) return [];

    return products
      .filter((item) => item.name.toLowerCase().includes(query))
      .slice(0, 5);
  }, [products, productName, selectedProduct]);

  const filteredSales = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return sales;

    return sales.filter((item) =>
      item.name.toLowerCase().includes(query)
    );
  }, [sales, search]);

  const completeSale = async () => {
    if (saving || loading) return;

    const cleanName = productName.trim();

    if (!cleanName || !quantity.trim()) {
      setMessage('Enter a product name and quantity.');
      return;
    }

    if (!Number.isInteger(qty) || qty <= 0) {
      setMessage('Enter a positive whole-number quantity.');
      return;
    }

    const productIndex = products.findIndex(
      (item) => item.name.trim().toLowerCase() === cleanName.toLowerCase()
    );

    if (productIndex === -1) {
      setMessage('Product not found. Add it to Inventory first.');
      return;
    }

    const product = products[productIndex];

    if (qty > product.quantity) {
      setMessage(`Only ${product.quantity} units are available.`);
      return;
    }

    if (!Number.isFinite(product.price) || product.price < 0) {
      setMessage('Please check the product price in Inventory.');
      return;
    }

    const updatedProducts = products.map((item, index) =>
      index === productIndex
        ? { ...item, quantity: item.quantity - qty }
        : item
    );

    const sale: Sale = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: product.name,
      quantity: qty,
      unitPrice: product.price,
      amount: product.price * qty,
      time: new Date().toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    };

    const updatedSales = [sale, ...sales];

    setSaving(true);
    setMessage('');

    try {
      await saveData('products', updatedProducts);

      try {
        await saveData('sales', updatedSales);
      } catch (error) {
        try {
          await saveData('products', products);
        } catch (rollbackError) {
          console.error('Inventory rollback failed:', rollbackError);
        }
        throw error;
      }

      setProducts(updatedProducts);
      setSales(updatedSales);
      setProductName('');
      setQuantity('');
      setMessage(`Sale completed! Bill total: ₹${sale.amount.toFixed(2)}`);
    } catch (error) {
      console.error('Sale error:', error);
      setMessage('Sale could not be saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.background,
      color: colors.text,
      borderColor: colors.border,
    },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.tag}>VYAPAR VOICE / BUSINESS</Text>

      <Text style={[styles.title, { color: colors.text }]}>
        Sales & Billing
      </Text>

      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Create bills and manage your business sales.
      </Text>

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>TOTAL REVENUE</Text>

        <Text style={styles.total}>
          ₹{totalRevenue.toLocaleString('en-IN', {
            maximumFractionDigits: 2,
          })}
        </Text>

        <View style={styles.summaryDivider} />

        <View style={styles.summaryRow}>
          <View>
            <Text style={styles.summaryValue}>{sales.length}</Text>
            <Text style={styles.summarySmall}>Transactions</Text>
          </View>

          <View>
            <Text style={styles.summaryValue}>{totalItemsSold}</Text>
            <Text style={styles.summarySmall}>Units Sold</Text>
          </View>
        </View>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Create New Bill
      </Text>

      <View style={[styles.form, { backgroundColor: colors.card }]}>
        <Text style={[styles.label, { color: colors.text }]}>
          Product Name
        </Text>

        <TextInput
          style={inputStyle}
          placeholder="Search product (e.g. Rice)"
          placeholderTextColor={colors.muted}
          value={productName}
          onChangeText={(value) => {
            setProductName(value);
            setMessage('');
          }}
        />

        {suggestions.length > 0 ? (
          <View style={[styles.suggestions, { borderColor: colors.border }]}>
            {suggestions.map((item) => (
              <Pressable
                key={item.id}
                style={styles.suggestionItem}
                onPress={() => setProductName(item.name)}
              >
                <Text style={{ color: colors.text, fontWeight: '600' }}>
                  {item.name}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  {item.quantity} available · ₹{item.price.toFixed(2)}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <Text style={[styles.label, { color: colors.text }]}>
          Quantity
        </Text>

        <TextInput
          style={inputStyle}
          placeholder="Enter quantity to sell"
          placeholderTextColor={colors.muted}
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="numeric"
        />

        {selectedProduct ? (
          <View style={styles.billPreview}>
            <Text style={styles.previewHeading}>BILL SUMMARY</Text>

            <View style={styles.previewRow}>
              <Text style={styles.previewText}>Product</Text>
              <Text style={styles.previewText}>{selectedProduct.name}</Text>
            </View>

            <View style={styles.previewRow}>
              <Text style={styles.previewText}>Available stock</Text>
              <Text style={styles.previewText}>
                {selectedProduct.quantity} units
              </Text>
            </View>

            <View style={styles.previewRow}>
              <Text style={styles.previewText}>Unit price</Text>
              <Text style={styles.previewText}>
                ₹{selectedProduct.price.toFixed(2)}
              </Text>
            </View>

            <View style={styles.previewRow}>
              <Text style={styles.previewText}>Quantity sold</Text>
              <Text style={styles.previewText}>
                {Number.isInteger(qty) && qty > 0 ? qty : 0}
              </Text>
            </View>

            <View style={styles.previewLine} />

            <View style={styles.previewRow}>
              <Text style={styles.previewTotal}>TOTAL BILL</Text>
              <Text style={styles.previewTotal}>
                ₹{billTotal.toFixed(2)}
              </Text>
            </View>

            {Number.isInteger(qty) && qty > selectedProduct.quantity ? (
              <Text style={styles.errorText}>
                Not enough stock available!
              </Text>
            ) : null}
          </View>
        ) : productName.trim() ? (
          <Text style={styles.errorText}>
            Product not found in Inventory.
          </Text>
        ) : null}

        <Pressable
          style={[
            styles.addButton,
            { opacity: saving || loading ? 0.6 : 1 },
          ]}
          onPress={completeSale}
          disabled={saving || loading}
        >
          <Text style={styles.addButtonText}>
            {saving ? 'Processing...' : '✓ Complete Sale'}
          </Text>
        </Pressable>

        {message ? (
          <Text style={[styles.message, { color: colors.muted }]}>
            {message}
          </Text>
        ) : null}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Sales History
      </Text>

      <TextInput
        style={inputStyle}
        placeholder="Search sales by product name..."
        placeholderTextColor={colors.muted}
        value={search}
        onChangeText={setSearch}
      />

      {loading ? (
        <Text style={{ color: colors.muted }}>Loading sales...</Text>
      ) : filteredSales.length === 0 ? (
        <View style={[styles.form, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.muted }}>
            {sales.length === 0
              ? 'No sales recorded yet. Complete your first sale!'
              : 'No matching sales found.'}
          </Text>
        </View>
      ) : (
        filteredSales.map((item) => (
          <View
            key={item.id}
            style={[
              styles.transaction,
              { backgroundColor: colors.card },
            ]}
          >
            <View style={styles.productIcon}>
              <Text style={styles.iconText}>₹</Text>
            </View>

            <View style={styles.transactionInfo}>
              <Text style={[styles.productName, { color: colors.text }]}>
                {item.name} × {item.quantity}
              </Text>

              <Text style={[styles.time, { color: colors.muted }]}>
                {item.time}
              </Text>

              <Text style={[styles.time, { color: colors.muted }]}>
                ₹{item.unitPrice.toFixed(2)} per unit
              </Text>
            </View>

            <Text style={styles.amount}>
              +₹{item.amount.toLocaleString('en-IN', {
                maximumFractionDigits: 2,
              })}
            </Text>
          </View>
        ))
      )}

      <Text style={[styles.footer, { color: colors.muted }]}>
        VYAPAR VOICE • Your Business, Your Voice
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: 24,
    paddingTop: 65,
    paddingBottom: 40,
  },
  tag: {
    color: '#E98235',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 15,
    marginTop: 8,
    marginBottom: 25,
  },
  summary: {
    backgroundColor: '#E98235',
    padding: 25,
    borderRadius: 22,
    marginBottom: 30,
  },
  summaryLabel: {
    color: '#FFF0E3',
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1.5,
  },
  total: {
    color: 'white',
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 12,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#FFFFFF55',
    marginVertical: 18,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryValue: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 22,
  },
  summarySmall: {
    color: '#FFF0E3',
    fontSize: 12,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  form: {
    padding: 18,
    borderRadius: 18,
    marginBottom: 30,
  },
  label: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    padding: 15,
    borderRadius: 12,
    marginBottom: 14,
    fontSize: 15,
  },
  suggestions: {
    borderWidth: 1,
    borderRadius: 12,
    marginTop: -8,
    marginBottom: 14,
    overflow: 'hidden',
  },
  suggestionItem: {
    padding: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#99999955',
    gap: 4,
  },
  billPreview: {
    backgroundColor: '#FFF0E3',
    padding: 16,
    borderRadius: 12,
    marginBottom: 15,
  },
  previewHeading: {
    color: '#E98235',
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 12,
    fontSize: 12,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 9,
    gap: 8,
  },
  previewText: {
    color: '#79543A',
    fontSize: 13,
  },
  previewLine: {
    height: 1,
    backgroundColor: '#E2C8B3',
    marginVertical: 8,
  },
  previewTotal: {
    color: '#392719',
    fontWeight: 'bold',
    fontSize: 16,
  },
  errorText: {
    color: '#C43D3D',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  addButton: {
    backgroundColor: '#392719',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  addButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 15,
  },
  message: {
    marginTop: 12,
    fontSize: 13,
  },
  transaction: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  productIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFF0E3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    color: '#E98235',
    fontSize: 20,
    fontWeight: 'bold',
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  productName: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  time: {
    fontSize: 12,
    marginTop: 5,
  },
  amount: {
    color: '#168B61',
    fontWeight: 'bold',
    fontSize: 14,
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 25,
  },
});
