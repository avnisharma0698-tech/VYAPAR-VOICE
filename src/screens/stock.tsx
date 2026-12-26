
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

export default function StockScreen() {
  const { colors } = useAppTheme();

  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const saved = await getData<Product[]>('products', []);
        if (active) setProducts(saved);
      } catch {
        if (active) setMessage('Could not load products.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, []);

  const updateProducts = async (updated: Product[]) => {
    setSaving(true);

    try {
      await saveData('products', updated);
      setProducts(updated);
      return true;
    } catch {
      setMessage('Could not save changes. Please try again.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setName('');
    setQuantity('');
    setPrice('');
    setEditingId(null);
  };

  const saveProduct = async () => {
    const cleanName = name.trim();
    const qty = Number(quantity);
    const cost = Number(price);

    if (!cleanName || quantity.trim() === '' || price.trim() === '') {
      setMessage('Please fill in all fields.');
      return;
    }

    if (
      !Number.isInteger(qty) ||
      qty < 0 ||
      !Number.isFinite(cost) ||
      cost < 0
    ) {
      setMessage('Enter a valid quantity and price.');
      return;
    }

    const duplicate = products.some(
      item =>
        item.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        item.id !== editingId
    );

    if (duplicate) {
      setMessage('This product already exists. Edit the existing product instead.');
      return;
    }

    const updated = editingId
      ? products.map(item =>
          item.id === editingId
            ? { ...item, name: cleanName, quantity: qty, price: cost }
            : item
        )
      : [
          ...products,
          {
            id: Date.now().toString(),
            name: cleanName,
            quantity: qty,
            price: cost,
          },
        ];

    const success = await updateProducts(updated);

    if (success) {
      const wasEditing = editingId !== null;
      resetForm();
      setMessage(
        wasEditing
          ? 'Product updated successfully!'
          : 'Product added successfully!'
      );
    }
  };

  const editProduct = (product: Product) => {
    setName(product.name);
    setQuantity(String(product.quantity));
    setPrice(String(product.price));
    setEditingId(product.id);
    setMessage('Editing product. Update the details below.');
  };

  const removeProduct = async (id: string) => {
    const updated = products.filter(item => item.id !== id);
    const success = await updateProducts(updated);

    if (success) {
      if (editingId === id) resetForm();
      setMessage('Product removed successfully.');
    }
  };

  const totalUnits = products.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const stockValue = products.reduce(
    (total, item) => total + item.quantity * item.price,
    0
  );

  const lowStock = products.filter(
    item => item.quantity <= 5
  ).length;

  const filteredProducts = useMemo(
    () =>
      products.filter(item =>
        item.name.toLowerCase().includes(search.trim().toLowerCase())
      ),
    [products, search]
  );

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
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.tag}>VYAPAR VOICE / BUSINESS</Text>

      <Text style={[styles.title, { color: colors.text }]}>
        Inventory
      </Text>

      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Manage your products, stock and inventory value.
      </Text>

      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Text style={styles.summaryNumber}>{products.length}</Text>
          <Text style={{ color: colors.muted }}>Products</Text>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.summaryNumber, { color: '#EF9145' }]}>
            {lowStock}
          </Text>
          <Text style={{ color: colors.muted }}>Low Stock</Text>
        </View>
      </View>

      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.summaryNumber, { color: '#3487DB' }]}>
            {totalUnits}
          </Text>
          <Text style={{ color: colors.muted }}>Total Units</Text>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.summaryNumber, { color: '#18A889' }]}>
            ₹{stockValue.toLocaleString('en-IN', {
              maximumFractionDigits: 2,
            })}
          </Text>
          <Text style={{ color: colors.muted }}>Stock Value</Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {editingId ? 'Edit Product' : 'Add New Product'}
        </Text>

        <TextInput
          style={inputStyle}
          placeholder="Product name (e.g. Rice)"
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
        />

        <TextInput
          style={inputStyle}
          placeholder="Quantity (e.g. 20)"
          placeholderTextColor={colors.muted}
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="numeric"
        />

        <TextInput
          style={inputStyle}
          placeholder="Price per unit (₹)"
          placeholderTextColor={colors.muted}
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
        />

        <Pressable
          style={[styles.addButton, saving && { opacity: 0.6 }]}
          onPress={saveProduct}
          disabled={saving}
        >
          <Text style={styles.addButtonText}>
            {saving
              ? 'Saving...'
              : editingId
                ? 'Update Product'
                : '+ Save Product'}
          </Text>
        </Pressable>

        {editingId && (
          <Pressable
            style={styles.cancelButton}
            onPress={() => {
              resetForm();
              setMessage('Editing cancelled.');
            }}
          >
            <Text style={styles.cancelText}>Cancel Editing</Text>
          </Pressable>
        )}

        {!!message && (
          <Text style={[styles.message, { color: colors.muted }]}>
            {message}
          </Text>
        )}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Your Products
      </Text>

      <TextInput
        style={inputStyle}
        placeholder="Search products..."
        placeholderTextColor={colors.muted}
        value={search}
        onChangeText={setSearch}
      />

      {loading ? (
        <Text style={{ color: colors.muted }}>Loading products...</Text>
      ) : filteredProducts.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.muted }}>
            {products.length === 0
              ? 'No products added yet. Add your first product above!'
              : 'No matching products found.'}
          </Text>
        </View>
      ) : (
        filteredProducts.map(product => (
          <View
            key={product.id}
            style={[styles.productCard, { backgroundColor: colors.card }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.productName, { color: colors.text }]}>
                {product.name}
              </Text>

              <Text style={{ color: colors.muted, marginTop: 5 }}>
                Quantity: {product.quantity}
              </Text>

              <Text style={{ color: colors.muted, marginTop: 3 }}>
                Price: ₹{product.price.toFixed(2)} per unit
              </Text>

              <Text style={{ color: '#18A889', marginTop: 4, fontWeight: 'bold' }}>
                Value: ₹{(product.quantity * product.price).toFixed(2)}
              </Text>

              {product.quantity <= 5 && (
                <Text style={styles.lowStockText}>
                  ⚠ Low stock alert
                </Text>
              )}
            </View>

            <View style={styles.actions}>
              <Pressable
                style={styles.editButton}
                onPress={() => editProduct(product)}
              >
                <Text style={styles.editText}>Edit</Text>
              </Pressable>

              <Pressable
                style={styles.removeButton}
                onPress={() => removeProduct(product.id)}
                disabled={saving}
              >
                <Text style={styles.removeText}>Delete</Text>
              </Pressable>
            </View>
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
  container: {
    padding: 22,
    paddingTop: 60,
    paddingBottom: 40,
  },
  tag: {
    color: '#18A889',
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
    fontSize: 14,
    marginTop: 8,
    marginBottom: 22,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  summaryCard: {
    flex: 1,
    padding: 17,
    borderRadius: 17,
    minHeight: 90,
    justifyContent: 'center',
  },
  summaryNumber: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#18A889',
    marginBottom: 5,
  },
  card: {
    padding: 19,
    borderRadius: 18,
    marginTop: 12,
    marginBottom: 23,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    padding: 14,
    marginBottom: 12,
    fontSize: 14,
  },
  addButton: {
    backgroundColor: '#18A889',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  addButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 15,
  },
  cancelButton: {
    padding: 12,
    alignItems: 'center',
  },
  cancelText: {
    color: '#7653D6',
    fontWeight: 'bold',
  },
  message: {
    marginTop: 12,
    fontSize: 13,
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 17,
    borderRadius: 15,
    marginBottom: 12,
  },
  productName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  lowStockText: {
    color: '#EF9145',
    fontWeight: 'bold',
    fontSize: 12,
    marginTop: 6,
  },
  actions: {
    gap: 8,
    marginLeft: 8,
  },
  editButton: {
    backgroundColor: '#E8E1FF',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  editText: {
    color: '#7653D6',
    fontSize: 12,
    fontWeight: 'bold',
  },
  removeButton: {
    backgroundColor: '#FCE8E8',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  removeText: {
    color: '#C43D3D',
    fontSize: 12,
    fontWeight: 'bold',
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 25,
  },
});
