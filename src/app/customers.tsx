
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

type Customer = {
  id: string;
  name: string;
  phone: string;
};

const INITIAL_CUSTOMERS: Customer[] = [
  { id: '1', name: 'Rahul Sharma', phone: '9876543210' },
  { id: '2', name: 'Priya Verma', phone: '9876501234' },
  { id: '3', name: 'Amit Gupta', phone: '9876512345' },
];

export default function CustomersScreen() {
  const { colors } = useAppTheme();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadCustomers() {
      try {
        const saved = await getData<Customer[]>(
          'customers',
          INITIAL_CUSTOMERS
        );

        if (active) setCustomers(saved);
      } catch (error) {
        console.error('Customer loading error:', error);
        if (active) setMessage('Could not load customers.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCustomers();

    return () => {
      active = false;
    };
  }, []);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return customers;

    return customers.filter(
      (customer) =>
        customer.name.toLowerCase().includes(query) ||
        customer.phone.includes(query)
    );
  }, [customers, search]);

  const resetForm = () => {
    setName('');
    setPhone('');
    setEditingId(null);
  };

  const saveCustomer = async () => {
    if (saving) return;

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      setMessage('Please enter the customer name.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setMessage('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    const duplicate = customers.some(
      (customer) =>
        customer.phone === cleanPhone &&
        customer.id !== editingId
    );

    if (duplicate) {
      setMessage('This phone number is already registered.');
      return;
    }

    const updatedCustomers = editingId
      ? customers.map((customer) =>
          customer.id === editingId
            ? { ...customer, name: cleanName, phone: cleanPhone }
            : customer
        )
      : [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: cleanName,
            phone: cleanPhone,
          },
          ...customers,
        ];

    setSaving(true);
    setMessage('');

    try {
      await saveData('customers', updatedCustomers);
      setCustomers(updatedCustomers);
      resetForm();
      setMessage(editingId ? 'Customer updated successfully!' : 'Customer added successfully!');
    } catch (error) {
      console.error('Customer save error:', error);
      setMessage('Could not save customer. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const editCustomer = (customer: Customer) => {
    setEditingId(customer.id);
    setName(customer.name);
    setPhone(customer.phone);
    setMessage('Editing customer details.');
  };

  const deleteCustomer = async (id: string) => {
    if (saving) return;

    const updatedCustomers = customers.filter(
      (customer) => customer.id !== id
    );

    setSaving(true);
    setMessage('');

    try {
      await saveData('customers', updatedCustomers);
      setCustomers(updatedCustomers);

      if (editingId === id) resetForm();

      setMessage('Customer deleted successfully.');
    } catch (error) {
      console.error('Customer delete error:', error);
      setMessage('Could not delete customer. Please try again.');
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
        Customers
      </Text>

      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Build stronger customer relationships.
      </Text>

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>TOTAL CUSTOMERS</Text>
        <Text style={styles.total}>{customers.length}</Text>
        <Text style={styles.summaryNote}>Registered customers</Text>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        {editingId ? 'Edit Customer' : 'Add New Customer'}
      </Text>

      <View style={[styles.form, { backgroundColor: colors.card }]}>
        <Text style={[styles.label, { color: colors.text }]}>
          Customer Name
        </Text>

        <TextInput
          style={inputStyle}
          placeholder="Enter full name"
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
        />

        <Text style={[styles.label, { color: colors.text }]}>
          Mobile Number
        </Text>

        <TextInput
          style={inputStyle}
          placeholder="10-digit mobile number"
          placeholderTextColor={colors.muted}
          value={phone}
          onChangeText={(value) =>
            setPhone(value.replace(/\D/g, '').slice(0, 10))
          }
          keyboardType="phone-pad"
          maxLength={10}
        />

        <Pressable
          style={[styles.addButton, { opacity: saving || loading ? 0.6 : 1 }]}
          onPress={saveCustomer}
          disabled={saving || loading}
        >
          <Text style={styles.addButtonText}>
            {saving
              ? 'Saving...'
              : editingId
                ? '✓ Update Customer'
                : '+ Add Customer'}
          </Text>
        </Pressable>

        {editingId ? (
          <Pressable style={styles.cancelButton} onPress={resetForm}>
            <Text style={styles.cancelText}>Cancel Editing</Text>
          </Pressable>
        ) : null}

        {message ? (
          <Text style={[styles.message, { color: colors.muted }]}>
            {message}
          </Text>
        ) : null}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Customer Directory
      </Text>

      <TextInput
        style={inputStyle}
        placeholder="Search name or phone number..."
        placeholderTextColor={colors.muted}
        value={search}
        onChangeText={setSearch}
      />

      {loading ? (
        <Text style={{ color: colors.muted }}>Loading customers...</Text>
      ) : filteredCustomers.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.muted }}>
            {customers.length === 0
              ? 'No customers added yet.'
              : 'No matching customers found.'}
          </Text>
        </View>
      ) : (
        filteredCustomers.map((customer) => (
          <View
            key={customer.id}
            style={[
              styles.customerCard,
              { backgroundColor: colors.card },
            ]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {customer.name.charAt(0).toUpperCase()}
              </Text>
            </View>

            <View style={styles.customerInfo}>
              <Text style={[styles.customerName, { color: colors.text }]}>
                {customer.name}
              </Text>

              <Text style={[styles.phone, { color: colors.muted }]}>
                {customer.phone}
              </Text>
            </View>

            <View style={styles.actions}>
              <Pressable
                style={styles.editButton}
                onPress={() => editCustomer(customer)}
              >
                <Text style={styles.editText}>Edit</Text>
              </Pressable>

              <Pressable
                style={styles.deleteButton}
                onPress={() => deleteCustomer(customer.id)}
                disabled={saving}
              >
                <Text style={styles.deleteText}>Delete</Text>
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
  container: { flex: 1 },
  content: {
    padding: 24,
    paddingTop: 65,
    paddingBottom: 40,
  },
  tag: {
    color: '#D65D8A',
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
    backgroundColor: '#D65D8A',
    padding: 25,
    borderRadius: 22,
    marginBottom: 30,
  },
  summaryLabel: {
    color: '#FFEAF1',
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1.5,
  },
  total: {
    color: 'white',
    fontSize: 38,
    fontWeight: 'bold',
    marginTop: 12,
  },
  summaryNote: {
    color: '#FFEAF1',
    marginTop: 8,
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
  addButton: {
    backgroundColor: '#D65D8A',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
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
    color: '#D65D8A',
    fontWeight: 'bold',
  },
  message: {
    marginTop: 12,
    fontSize: 13,
  },
  customerCard: {
    padding: 15,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#FFE1EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#D65D8A',
    fontSize: 19,
    fontWeight: 'bold',
  },
  customerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  customerName: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  phone: {
    fontSize: 12,
    marginTop: 5,
  },
  actions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  editButton: {
    backgroundColor: '#FCE5EE',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  editText: {
    color: '#B64270',
    fontWeight: 'bold',
    fontSize: 12,
  },
  deleteButton: {
    backgroundColor: '#FDE8E7',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  deleteText: {
    color: '#C43D3D',
    fontWeight: 'bold',
    fontSize: 12,
  },
  emptyCard: {
    padding: 18,
    borderRadius: 14,
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 25,
  },
});
