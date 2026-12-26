
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  products: '@vyapar_voice/products',
  sales: '@vyapar_voice/sales',
  customers: '@vyapar_voice/customers',
  reminders: '@vyapar_voice/reminders',
  expenses: '@vyapar_voice/expenses',
};

export type StorageSection = keyof typeof STORAGE_KEYS;

export async function saveData<T>(
  section: StorageSection,
  data: T
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS[section],
      JSON.stringify(data)
    );
  } catch (error) {
    console.error(`Error saving ${section}:`, error);
    throw error;
  }
}

export async function getData<T>(
  section: StorageSection,
  defaultValue: T
): Promise<T> {
  try {
    const storedData = await AsyncStorage.getItem(
      STORAGE_KEYS[section]
    );

    return storedData === null
      ? defaultValue
      : (JSON.parse(storedData) as T);
  } catch (error) {
    console.error(`Error loading ${section}:`, error);
    return defaultValue;
  }
}

export async function clearData(
  section: StorageSection
): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEYS[section]);
}
