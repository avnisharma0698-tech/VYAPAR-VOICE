
import * as Speech from 'expo-speech';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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

type Reminder = {
  id: string;
  title: string;
  date: string;
  time?: string;
  done: boolean;
  notificationId?: string;
};

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[.,!?]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseSpokenTime(value: string): string | null {
  const twelve = value.match(
    /\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)\b/i
  );

  if (twelve) {
    let hour = Number(twelve[1]);
    const minute = Number(twelve[2] || 0);
    const period = twelve[3].replace(/\./g, '').toLowerCase();

    if (hour < 1 || hour > 12 || minute > 59) return null;

    if (period === 'pm' && hour !== 12) hour += 12;
    if (period === 'am' && hour === 12) hour = 0;

    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
  }

  const twentyFour = value.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);

  if (twentyFour) {
    const hour = Number(twentyFour[1]);
    const minute = Number(twentyFour[2]);

    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
  }

  return null;
}

function extractDate(value: string) {
  const text = value.toLowerCase();

  if (text.includes('tomorrow')) return 'Tomorrow';
  if (text.includes('today')) return 'Today';

  const days = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ];

  for (const day of days) {
    if (text.includes(day)) {
      return day.charAt(0).toUpperCase() + day.slice(1);
    }
  }

  return 'Today';
}

function extractReminderTitle(value: string) {
  return value
    .replace(
      /^(please\s+)?(remind me to|remind me|create reminder|add reminder|set reminder)\s*/i,
      ''
    )
    .replace(/\b(today|tomorrow)\b/gi, '')
    .replace(
      /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
      ''
    )
    .replace(/\b(at|on)\b/gi, '')
    .replace(/\b\d{1,2}(:\d{2})?\s*(am|pm)?\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function findProduct(products: Product[], spokenName: string) {
  const name = spokenName
    .replace(/\b(my|the|product|item|inventory|stock)\b/g, '')
    .trim();

  return (
    products.find(
      (product) => product.name.toLowerCase() === name
    ) ||
    products.find(
      (product) =>
        product.name.toLowerCase().includes(name) ||
        name.includes(product.name.toLowerCase())
    )
  );
}

function findReminder(reminders: Reminder[], command: string) {
  const ignored = new Set([
    'delete',
    'remove',
    'cancel',
    'complete',
    'completed',
    'finish',
    'finished',
    'mark',
    'done',
    'reminder',
    'reminders',
    'remind',
    'my',
    'the',
    'to',
    'as',
    'please',
    'change',
    'update',
    'reschedule',
    'move',
    'time',
    'at',
    'for',
    'on',
    'today',
    'tomorrow',
    'am',
    'pm',
  ]);

  const words = command
    .replace(/\d{1,2}(:\d{2})?\s*(am|pm)?/g, '')
    .split(' ')
    .filter((word) => word.length > 2 && !ignored.has(word));

  return reminders.find((reminder) => {
    const title = reminder.title.toLowerCase();
    return words.some((word) => title.includes(word));
  });
}

function isToday(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return false;

  const today = new Date();

  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

export default function VoiceScreen() {
  const { colors, darkMode } = useAppTheme();

  const [transcript, setTranscript] = useState('');
  const [status, setStatus] = useState('Tap the microphone and speak.');
  const [processing, setProcessing] = useState(false);
  const [listening, setListening] = useState(false);

  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results?.[0]?.transcript ?? '';
    setTranscript(text);
  });

  useSpeechRecognitionEvent('error', (event) => {
    setListening(false);
    setStatus(`Speech recognition error: ${event.message}`);
  });

  useSpeechRecognitionEvent('end', () => {
    setListening(false);
  });

  useEffect(() => {
    return () => {
      try {
        ExpoSpeechRecognitionModule.stop();
      } catch {
        // Recognition may already be stopped.
      }

      Speech.stop();
    };
  }, []);

  function speak(message: string) {
    Speech.stop();
    Speech.speak(message, {
      language: 'en-IN',
      rate: 0.95,
    });
  }

  async function startListening() {
    try {
      setTranscript('');
      setStatus('Listening...');

      const permission =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();

      if (!permission.granted) {
        setStatus('Please allow microphone permission to use voice commands.');
        return;
      }

      setListening(true);

      await ExpoSpeechRecognitionModule.start({
        lang: 'en-IN',
        interimResults: false,
        continuous: false,
      });
    } catch (error) {
      console.error('Microphone error:', error);
      setListening(false);
      setStatus('Could not start the microphone. Please try again.');
    }
  }

  async function processCommand() {
    const command = normalize(transcript);

    if (!command) {
      setStatus('Please speak or type a command first.');
      return;
    }

    setProcessing(true);
    setStatus('Processing your command...');

    try {
      const [products, sales, reminders] = await Promise.all([
        getData<Product[]>('products', []),
        getData<Sale[]>('sales', []),
        getData<Reminder[]>('reminders', []),
      ]);

      let answer = '';

      // 1. SHOW TODAY'S REMINDERS
      const asksTodayReminders =
        /(reminder|reminders|task|tasks)/.test(command) &&
        /today/.test(command) &&
        /(what|show|list|have|any|tell|display|do i)/.test(command);

      if (asksTodayReminders) {
        const todayReminders = reminders.filter(
          (item) =>
            !item.done && item.date.toLowerCase() === 'today'
        );

        answer = todayReminders.length
          ? `Your reminders for today are: ${todayReminders
              .map(
                (item) =>
                  `${item.title}${item.time ? ` at ${item.time}` : ''}`
              )
              .join(', ')}.`
          : 'You have no pending reminders for today.';
      }

      // 2. DELETE REMINDER
      else if (
        /(delete|remove|cancel)/.test(command) &&
        /(reminder|remind|my)/.test(command)
      ) {
        const selected = findReminder(reminders, command);

        if (!selected) {
          answer = 'I could not find that reminder. Please say its title.';
        } else {
          await saveData(
            'reminders',
            reminders.filter((item) => item.id !== selected.id)
          );

          answer = `Deleted your reminder: ${selected.title}.`;
        }
      }

      // 3. COMPLETE REMINDER
      else if (
        /(complete|completed|finish|finished|done)/.test(command) &&
        /(reminder|remind|mark|my)/.test(command)
      ) {
        const selected = findReminder(reminders, command);

        if (!selected) {
          answer = 'I could not find that reminder. Please say its title.';
        } else {
          const updated = reminders.map((item) =>
            item.id === selected.id ? { ...item, done: true } : item
          );

          await saveData('reminders', updated);
          answer = `Completed: ${selected.title}.`;
        }
      }

      // 4. CHANGE REMINDER TIME
      else if (
        /(change|update|reschedule|move)/.test(command) &&
        /(reminder|remind|time|to)/.test(command)
      ) {
        const selected = findReminder(reminders, command);
        const newTime = parseSpokenTime(command);

        if (!selected) {
          answer = 'I could not find that reminder. Please say its title.';
        } else if (!newTime) {
          answer = 'Please include a new time, such as 11 AM or 3:30 PM.';
        } else {
          const updated = reminders.map((item) =>
            item.id === selected.id
              ? { ...item, time: newTime, notificationId: undefined }
              : item
          );

          await saveData('reminders', updated);

          answer = `Changed ${selected.title} to ${newTime}. Open the Reminders page to refresh its notification.`;
        }
      }

      // 5. CREATE REMINDER
      else if (
        /remind me to|remind me|create reminder|add reminder|set reminder/.test(
          command
        )
      ) {
        const reminderTitle = extractReminderTitle(command);
        const reminderTime = parseSpokenTime(command) || '09:00 AM';
        const reminderDate = extractDate(command);

        if (!reminderTitle) {
          answer = 'Please tell me what you want to be reminded about.';
        } else {
          const newReminder: Reminder = {
            id: Date.now().toString(),
            title: reminderTitle,
            date: reminderDate,
            time: reminderTime,
            done: false,
          };

          await saveData('reminders', [...reminders, newReminder]);

          answer = `Your reminder has been saved: ${reminderTitle}, ${reminderDate}, at ${reminderTime}.`;
        }
      }

      // 6. ADD INVENTORY
      else {
        const addMatch = command.match(
          /(?:add|increase|insert|restock|put)\s+(\d+)\s+(?:units?\s+of\s+|pieces?\s+of\s+)?(.+?)(?:\s+(?:to|in)\s+(?:my\s+)?(?:inventory|stock))?$/
        );

        if (addMatch && !/(sale|sales)/.test(command)) {
          const quantity = Number(addMatch[1]);
          const name = addMatch[2].trim();
          const product = findProduct(products, name);

          if (quantity <= 0) {
            answer = 'Please provide a quantity greater than zero.';
          } else if (!product) {
            answer = `I could not find ${name} in your inventory. Add it on the Stock page first.`;
          } else {
            const updated = products.map((item) =>
              item.id === product.id
                ? { ...item, quantity: item.quantity + quantity }
                : item
            );

            await saveData('products', updated);

            answer = `Added ${quantity} units of ${product.name}. New stock: ${product.quantity + quantity}.`;
          }
        }

        // 7. RECORD SALE
        else {
          const sellMatch = command.match(
            /(?:add\s+a\s+sale\s+of|record\s+(?:a\s+)?sale\s+of|make\s+a\s+sale\s+of|sell|sold)\s+(\d+)\s+(?:units?\s+of\s+|pieces?\s+of\s+)?(.+)$/
          );

          if (sellMatch) {
            const quantity = Number(sellMatch[1]);
            const name = sellMatch[2]
              .replace(/\b(to|for)\s+(the\s+)?customer\b.*$/i, '')
              .trim();

            const product = findProduct(products, name);

            if (quantity <= 0) {
              answer = 'Please provide a quantity greater than zero.';
            } else if (!product) {
              answer = `I could not find ${name} in your inventory.`;
            } else if (product.quantity < quantity) {
              answer = `Only ${product.quantity} units of ${product.name} are available.`;
            } else if (product.price <= 0) {
              answer = `The price of ${product.name} is invalid. Please update it on the Stock page.`;
            } else {
              const sale: Sale = {
                id: Date.now().toString(),
                name: product.name,
                quantity,
                unitPrice: product.price,
                amount: quantity * product.price,
                time: new Date().toLocaleString(),
              };

              const updatedProducts = products.map((item) =>
                item.id === product.id
                  ? { ...item, quantity: item.quantity - quantity }
                  : item
              );

              await saveData('products', updatedProducts);

              try {
                await saveData('sales', [...sales, sale]);
              } catch (error) {
                await saveData('products', products);
                throw error;
              }

              answer = `Sale recorded successfully. ${quantity} units of ${product.name} sold for ${sale.amount}. Remaining stock: ${product.quantity - quantity}.`;
            }
          }

          // 8. TODAY'S SALES
          else if (
            /(today)/.test(command) &&
            /(sales|revenue|earning|earnings|sold)/.test(command)
          ) {
            const todaySales = sales.filter((sale) => isToday(sale.time));
            const total = todaySales.reduce(
              (sum, item) => sum + item.amount,
              0
            );

            answer = `Today's recorded sales are ${total}. You have ${todaySales.length} sales transactions today.`;
          }

          // 9. TOTAL SALES
          else if (/(sales|revenue|earnings|earning)/.test(command)) {
            const total = sales.reduce(
              (sum, item) => sum + item.amount,
              0
            );

            answer = `Your total recorded sales are ${total}. You have ${sales.length} orders.`;
          }

          // 10. INVENTORY REPORT
          else if (/(stock|inventory|products|items)/.test(command)) {
            const lowStock = products.filter(
              (item) => item.quantity <= 5
            );

            const totalUnits = products.reduce(
              (sum, item) => sum + item.quantity,
              0
            );

            answer = `You have ${products.length} products and ${totalUnits} total units in stock. ${lowStock.length} products have low stock.`;

            if (lowStock.length) {
              answer += ` Low stock products: ${lowStock
                .map(
                  (item) => `${item.name}, ${item.quantity} units`
                )
                .join('; ')}.`;
            }
          }

          // 11. GREETING
          else if (
            /(hello|hi|hey|good morning|good evening)/.test(command)
          ) {
            answer =
              'Hello! I am VYAPAR VOICE. How can I help you today?';
          }

          // 12. HELP
          else if (/(help|what can you do)/.test(command)) {
            answer =
              'I can add stock, record sales, check today’s sales, show inventory, create reminders, delete reminders, complete reminders and change reminder times.';
          }

          // 13. BUSINESS SUGGESTIONS
          else if (
            /(business|improve|grow|increase sales|customers|marketing|ideas)/.test(
              command
            )
          ) {
            answer =
              'Try combo offers, loyalty rewards, WhatsApp promotions, customer feedback and keeping popular products in stock.';
          }

          // 14. UNKNOWN COMMAND
          else {
            answer = `I heard "${transcript}", but I could not understand the command. Please try one of the examples below.`;
          }
        }
      }

      setStatus(answer);
      speak(answer);
    } catch (error) {
      console.error('Voice command error:', error);

      setStatus(
        'Something went wrong. Your command could not be completed. Please try again.'
      );
    } finally {
      setProcessing(false);
    }
  }

  const card = darkMode ? colors.card : '#FFFFFF';

  const examples = [
    'Add 5 units of rice to stock',
    'Add a sale of 2 units of rice',
    'Sell 2 units of rice',
    'Show my sales',
    'Show today’s sales',
    'Show my inventory',
    'Remind me to pay supplier tomorrow at 11 AM',
    'What reminders do I have today?',
    'Delete my reminder to pay supplier',
    'Mark pay supplier as completed',
    'Change pay supplier to 3 PM',
    'Give me ideas to increase sales',
  ];

  return (
    <ScrollView
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.tag}>VYAPAR VOICE AI</Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        Your Business, Your Voice
      </Text>

      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Speak naturally. Let your business assistant help.
      </Text>

      <View style={styles.voiceArea}>
        <Pressable
          onPress={startListening}
          disabled={processing}
          style={[
            styles.micButton,
            listening && styles.micListening,
            processing && styles.disabledButton,
          ]}
        >
          <Text style={styles.micIcon}>
            {listening ? '🎙️' : '🎤'}
          </Text>
        </Pressable>

        <Text style={[styles.micLabel, { color: colors.text }]}>
          {listening ? 'Listening...' : 'Tap to speak'}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          What I heard
        </Text>

        <TextInput
          style={[
            styles.transcript,
            {
              color: colors.text,
              borderColor: colors.border,
              backgroundColor: darkMode ? '#211E32' : '#F7F5FF',
            },
          ]}
          value={transcript}
          onChangeText={setTranscript}
          placeholder="Speak or type your command here..."
          placeholderTextColor={colors.muted}
          multiline
        />

        <Pressable
          style={[
            styles.actionButton,
            processing && styles.disabledButton,
          ]}
          onPress={processCommand}
          disabled={processing}
        >
          {processing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.actionText}>
              ⚡ Execute Command
            </Text>
          )}
        </Pressable>
      </View>

      <View style={[styles.card, { backgroundColor: card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          Assistant Response
        </Text>

        <Text style={[styles.status, { color: colors.muted }]}>
          {status}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          Try These Commands
        </Text>

        {examples.map((example, index) => (
          <Pressable
            key={index}
            style={styles.example}
            onPress={() => {
              setTranscript(example);
              setStatus('Command selected. Tap Execute Command.');
            }}
          >
            <Text style={styles.exampleIcon}>✦</Text>

            <Text
              style={[
                styles.exampleText,
                { color: colors.text },
              ]}
            >
              {example}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.footer, { color: colors.muted }]}>
        VYAPAR VOICE • Your Business, Your Voice.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    padding: 20,
    paddingBottom: 45,
  },

  tag: {
    color: '#7653D6',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 12,
  },

  heading: {
    fontSize: 27,
    fontWeight: '900',
    marginTop: 10,
  },

  subtitle: {
    fontSize: 14,
    marginTop: 8,
    lineHeight: 21,
  },

  voiceArea: {
    alignItems: 'center',
    paddingVertical: 30,
  },

  micButton: {
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: '#7653D6',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },

  micListening: {
    backgroundColor: '#E05B8D',
  },

  micIcon: {
    fontSize: 43,
  },

  micLabel: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 14,
  },

  card: {
    borderRadius: 20,
    padding: 17,
    marginBottom: 16,
    elevation: 2,
  },

  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 13,
  },

  transcript: {
    minHeight: 85,
    borderWidth: 1,
    borderRadius: 13,
    padding: 13,
    fontSize: 15,
    textAlignVertical: 'top',
  },

  actionButton: {
    backgroundColor: '#7653D6',
    padding: 16,
    borderRadius: 13,
    alignItems: 'center',
    marginTop: 14,
    minHeight: 50,
    justifyContent: 'center',
  },

  disabledButton: {
    opacity: 0.6,
  },

  actionText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },

  status: {
    fontSize: 14,
    lineHeight: 22,
  },

  example: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },

  exampleIcon: {
    color: '#7653D6',
    fontSize: 17,
    marginRight: 10,
  },

  exampleText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },

  footer: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 12,
  },
});
