
import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getData, saveData } from '../components/storage';
import { useAppTheme } from '../components/theme-context';

type Reminder = {
  id: string;
  title: string;
  date: string;
  time?: string;
  done: boolean;
  notificationId?: string;
};

const INITIAL_REMINDERS: Reminder[] = [
  { id: '1', title: 'Pay supplier', date: 'Tomorrow', time: '09:00 AM', done: false },
  { id: '2', title: 'Check stock delivery', date: 'Today', time: '09:00 AM', done: false },
  { id: '3', title: 'Customer follow-up', date: 'Friday', time: '09:00 AM', done: true },
];

const GOLD = '#C89527';

function parseTime(value: string) {
  const text = value.trim().toUpperCase();

  const twelve = text.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);

  if (twelve) {
    let hour = Number(twelve[1]);
    const minute = Number(twelve[2]);

    if (hour < 1 || hour > 12 || minute > 59) return null;

    if (twelve[3] === 'AM' && hour === 12) hour = 0;
    if (twelve[3] === 'PM' && hour !== 12) hour += 12;

    return { hour, minute };
  }

  const twentyFour = text.match(/^(\d{1,2}):(\d{2})$/);

  if (twentyFour) {
    const hour = Number(twentyFour[1]);
    const minute = Number(twentyFour[2]);

    if (hour > 23 || minute > 59) return null;

    return { hour, minute };
  }

  return null;
}

function getReminderDate(dateText: string, timeText: string) {
  const time = parseTime(timeText);
  if (!time) return null;

  const now = new Date();
  const text = dateText.trim().toLowerCase();
  const target = new Date(now);

  if (text === 'today') {
    target.setHours(time.hour, time.minute, 0, 0);

    // Do not silently move a Today reminder to tomorrow.
    if (target <= now) return null;

    return target;
  }

  if (text === 'tomorrow') {
    target.setDate(target.getDate() + 1);
    target.setHours(time.hour, time.minute, 0, 0);
    return target;
  }

  const weekdays = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ];

  const weekday = weekdays.findIndex(
    (day) => text === day || text === `next ${day}`
  );

  if (weekday !== -1) {
    let difference = (weekday - now.getDay() + 7) % 7;

    if (text.startsWith('next ') && difference === 0) {
      difference = 7;
    }

    target.setDate(target.getDate() + difference);
    target.setHours(time.hour, time.minute, 0, 0);

    if (target <= now) {
      target.setDate(target.getDate() + 7);
    }

    return target;
  }

  // Supports dates such as 25 December or 25 Dec.
  const parsedDate = new Date(`${dateText} ${now.getFullYear()}`);

  if (!Number.isNaN(parsedDate.getTime())) {
    parsedDate.setHours(time.hour, time.minute, 0, 0);

    if (parsedDate > now) return parsedDate;
  }

  return null;
}

async function cancelReminderNotification(id?: string) {
  if (!id) return;

  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch (error) {
    console.log('Notification cancellation:', error);
  }
}

async function scheduleReminder(reminder: Reminder) {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(
        'business-reminders',
        {
          name: 'Business Reminders',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          sound: 'default',
        }
      );
    }

    const triggerDate = getReminderDate(
      reminder.date,
      reminder.time || '09:00 AM'
    );

    if (!triggerDate) return null;

    const permission = await Notifications.getPermissionsAsync();

    let granted = permission.granted;

    if (!granted) {
      const requested = await Notifications.requestPermissionsAsync();
      granted = requested.granted;
    }

    if (!granted) return null;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: 'VYAPAR VOICE Reminder',
        body: reminder.title,
        sound: 'default',
        data: { reminderId: reminder.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        ...(Platform.OS === 'android'
          ? { channelId: 'business-reminders' }
          : {}),
      },
    });
  } catch (error) {
    console.log('Notification scheduling unavailable:', error);
    return null;
  }
}

export default function RemindersScreen() {
  const { colors, darkMode } = useAppTheme();

  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('09:00 AM');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const cardBackground = darkMode ? colors.card : '#FFFFFF';

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadReminders() {
        try {
          const saved = await getData<Reminder[]>(
            'reminders',
            INITIAL_REMINDERS
          );

          const scheduled =
            await Notifications.getAllScheduledNotificationsAsync();

          // Match scheduled notifications using their reminder ID.
          // This prevents creating duplicates when a notification
          // was scheduled but its ID was not saved successfully.
          const notificationMap = new Map<string, string[]>();

          for (const notification of scheduled) {
            const reminderId = notification.content.data?.reminderId;

            if (typeof reminderId === 'string') {
              const existing = notificationMap.get(reminderId) || [];
              existing.push(notification.identifier);
              notificationMap.set(reminderId, existing);
            }
          }

          const updated: Reminder[] = [];

          for (const item of saved) {
            if (item.done) {
              const oldIds = notificationMap.get(item.id) || [];

              for (const id of oldIds) {
                await cancelReminderNotification(id);
              }

              updated.push({
                ...item,
                notificationId: undefined,
              });

              continue;
            }

            const existingIds = notificationMap.get(item.id) || [];

            if (existingIds.length > 0) {
              const correctId = item.notificationId &&
                existingIds.includes(item.notificationId)
                ? item.notificationId
                : existingIds[0];

              // Remove extra notifications for this same reminder.
              for (const id of existingIds) {
                if (id !== correctId) {
                  await cancelReminderNotification(id);
                }
              }

              updated.push({
                ...item,
                notificationId: correctId,
              });

              continue;
            }

            // Only schedule if there is no existing notification.
            const notificationId = await scheduleReminder(item);

            updated.push({
              ...item,
              notificationId: notificationId || undefined,
            });
          }

          if (active) {
            setReminders(updated);
            setLoaded(true);
          }

          await saveData('reminders', updated);
        } catch (error) {
          console.log('Reminder loading error:', error);

          if (active) {
            setLoaded(true);
            setMessage('Could not refresh notifications.');
          }
        }
      }

      loadReminders();

      return () => {
        active = false;
      };
    }, [])
  );

  async function updateReminders(updated: Reminder[]) {
    await saveData('reminders', updated);
    setReminders(updated);
  }

  function resetForm() {
    setTitle('');
    setDate('');
    setTime('09:00 AM');
    setEditingId(null);
  }

  async function saveReminder() {
    if (saving) return;

    const cleanTitle = title.trim();
    const cleanDate = date.trim();
    const cleanTime = time.trim().toUpperCase();

    if (!cleanTitle || !cleanDate) {
      setMessage('Enter a reminder title and date.');
      return;
    }

    if (!parseTime(cleanTime)) {
      setMessage('Use a time like 10:30 AM, 2:00 PM or 18:45.');
      return;
    }

    if (!getReminderDate(cleanDate, cleanTime)) {
      setMessage(
        cleanDate.toLowerCase() === 'today'
          ? 'That time has already passed today. Choose a future time.'
          : 'Invalid date. Use Today, Tomorrow, a weekday or a future date.'
      );
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      let updated: Reminder[];

      if (editingId) {
        const oldReminder = reminders.find(
          (item) => item.id === editingId
        );

        if (!oldReminder) {
          setMessage('Reminder could not be found.');
          return;
        }

        await cancelReminderNotification(oldReminder.notificationId);

        const editedReminder: Reminder = {
          ...oldReminder,
          title: cleanTitle,
          date: cleanDate,
          time: cleanTime,
          done: false,
          notificationId: undefined,
        };

        updated = reminders.map((item) =>
          item.id === editingId ? editedReminder : item
        );

        await updateReminders(updated);

        const notificationId = await scheduleReminder(editedReminder);

        if (notificationId) {
          updated = updated.map((item) =>
            item.id === editingId
              ? { ...item, notificationId }
              : item
          );

          await updateReminders(updated);
        }

        setMessage(
          notificationId
            ? 'Reminder updated and notification scheduled!'
            : 'Reminder updated, but notification could not be scheduled.'
        );
      } else {
        const newReminder: Reminder = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: cleanTitle,
          date: cleanDate,
          time: cleanTime,
          done: false,
        };

        updated = [newReminder, ...reminders];

        await updateReminders(updated);

        const notificationId = await scheduleReminder(newReminder);

        if (notificationId) {
          updated = updated.map((item) =>
            item.id === newReminder.id
              ? { ...item, notificationId }
              : item
          );

          await updateReminders(updated);
        }

        setMessage(
          notificationId
            ? 'Reminder saved and notification scheduled!'
            : 'Reminder saved, but notification could not be scheduled.'
        );
      }

      resetForm();
    } catch (error) {
      console.error('Reminder save error:', error);
      setMessage('Could not save reminder. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function editReminder(item: Reminder) {
    setEditingId(item.id);
    setTitle(item.title);
    setDate(item.date);
    setTime(item.time || '09:00 AM');
    setMessage('Editing reminder. Update the details and save.');
  }

  async function toggleReminder(id: string) {
    if (saving) return;

    const selected = reminders.find((item) => item.id === id);
    if (!selected) return;

    setSaving(true);
    setMessage('');

    try {
      const completing = !selected.done;

      if (completing) {
        await cancelReminderNotification(selected.notificationId);

        const updated = reminders.map((item) =>
          item.id === id
            ? { ...item, done: true, notificationId: undefined }
            : item
        );

        await updateReminders(updated);
        setMessage('Reminder marked as completed.');
      } else {
        const pendingReminder: Reminder = {
          ...selected,
          done: false,
          notificationId: undefined,
        };

        let updated = reminders.map((item) =>
          item.id === id ? pendingReminder : item
        );

        await updateReminders(updated);

        const notificationId = await scheduleReminder(pendingReminder);

        if (notificationId) {
          updated = updated.map((item) =>
            item.id === id ? { ...item, notificationId } : item
          );

          await updateReminders(updated);
          setMessage('Reminder marked as pending. Notification scheduled.');
        } else {
          setMessage(
            'Reminder marked as pending, but notification could not be scheduled.'
          );
        }
      }
    } catch (error) {
      console.error('Reminder update error:', error);
      setMessage('Could not update reminder.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteReminder(id: string) {
    if (saving) return;

    const selected = reminders.find((item) => item.id === id);
    if (!selected) return;

    setSaving(true);
    setMessage('');

    try {
      await cancelReminderNotification(selected.notificationId);

      // Also remove any duplicate scheduled notifications for this reminder.
      const scheduled =
        await Notifications.getAllScheduledNotificationsAsync();

      for (const notification of scheduled) {
        if (notification.content.data?.reminderId === id) {
          await cancelReminderNotification(notification.identifier);
        }
      }

      await updateReminders(
        reminders.filter((item) => item.id !== id)
      );

      if (editingId === id) resetForm();

      setMessage('Reminder deleted successfully.');
    } catch (error) {
      console.error('Reminder delete error:', error);
      setMessage('Could not delete reminder.');
    } finally {
      setSaving(false);
    }
  }

  const pending = reminders.filter((item) => !item.done).length;
  const completed = reminders.filter((item) => item.done).length;

  if (!loaded) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Loading reminders...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.heading, { color: colors.text }]}>
        Smart Reminders
      </Text>

      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Never miss an important business task.
      </Text>

      <View style={styles.statistics}>
        <View style={styles.summary}>
          <Text style={styles.summaryNumber}>{pending}</Text>
          <Text style={styles.summaryText}>Pending</Text>
        </View>

        <View style={[styles.summary, styles.completedSummary]}>
          <Text style={styles.summaryNumber}>{completed}</Text>
          <Text style={styles.summaryText}>Completed</Text>
        </View>

        <View style={[styles.summary, styles.totalSummary]}>
          <Text style={styles.summaryNumber}>{reminders.length}</Text>
          <Text style={styles.summaryText}>Total</Text>
        </View>
      </View>

      <View style={[styles.form, { backgroundColor: cardBackground }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {editingId ? 'Edit Reminder' : 'Create Reminder'}
        </Text>

        <TextInput
          style={[
            styles.input,
            {
              color: colors.text,
              borderColor: colors.border,
              backgroundColor: colors.background,
            },
          ]}
          placeholder="What do you need to remember?"
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={[
            styles.input,
            {
              color: colors.text,
              borderColor: colors.border,
              backgroundColor: colors.background,
            },
          ]}
          placeholder="Date: Today, Tomorrow, Monday..."
          placeholderTextColor={colors.muted}
          value={date}
          onChangeText={setDate}
        />

        <Text style={[styles.fieldLabel, { color: colors.text }]}>
          Reminder Time
        </Text>

        <TextInput
          style={[
            styles.input,
            {
              color: colors.text,
              borderColor: colors.border,
              backgroundColor: colors.background,
            },
          ]}
          placeholder="09:00 AM"
          placeholderTextColor={colors.muted}
          value={time}
          onChangeText={setTime}
          autoCapitalize="characters"
        />

        <Text style={[styles.hint, { color: colors.muted }]}>
          Examples: 10:30 AM, 2:00 PM or 18:45.
        </Text>

        <Pressable
          style={[styles.addButton, { opacity: saving ? 0.6 : 1 }]}
          onPress={saveReminder}
          disabled={saving}
        >
          <Text style={styles.addButtonText}>
            {saving
              ? 'Saving...'
              : editingId
                ? '✓ Update Reminder'
                : '+ Add Reminder'}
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
        Your Tasks
      </Text>

      {reminders.length === 0 ? (
        <Text style={[styles.empty, { color: colors.muted }]}>
          No reminders yet. Create your first reminder above.
        </Text>
      ) : (
        reminders.map((item) => (
          <View
            key={item.id}
            style={[
              styles.reminderCard,
              { backgroundColor: cardBackground },
            ]}
          >
            <Pressable
              style={styles.reminderContent}
              onPress={() => toggleReminder(item.id)}
              disabled={saving}
            >
              <View style={[styles.checkbox, item.done && styles.checkedBox]}>
                {item.done ? (
                  <Text style={styles.checkmark}>✓</Text>
                ) : null}
              </View>

              <View style={styles.reminderInfo}>
                <Text
                  style={[
                    styles.reminderTitle,
                    { color: colors.text },
                    item.done && styles.completedText,
                  ]}
                >
                  {item.title}
                </Text>

                <Text style={[styles.dateText, { color: colors.muted }]}>
                  {item.date} · {item.time || '09:00 AM'}
                </Text>

                <Text
                  style={[
                    styles.status,
                    { color: item.done ? '#2E9D68' : GOLD },
                  ]}
                >
                  {item.done ? 'Completed' : 'Pending'}
                </Text>
              </View>
            </Pressable>

            <View style={styles.actions}>
              <Pressable
                style={styles.editButton}
                onPress={() => editReminder(item)}
                disabled={saving}
              >
                <Text style={styles.editText}>Edit</Text>
              </Pressable>

              <Pressable
                style={styles.deleteButton}
                onPress={() => deleteReminder(item.id)}
                disabled={saving}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}

      <Text style={[styles.footer, { color: colors.muted }]}>
        Stay organised. Grow your business.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 27,
    fontWeight: '800',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 6,
    marginBottom: 20,
  },
  statistics: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 22,
  },
  summary: {
    flex: 1,
    backgroundColor: '#C89527',
    borderRadius: 15,
    padding: 14,
  },
  completedSummary: {
    backgroundColor: '#2E9D68',
  },
  totalSummary: {
    backgroundColor: '#6575B8',
  },
  summaryNumber: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '800',
  },
  summaryText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 4,
  },
  form: {
    padding: 18,
    borderRadius: 18,
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  hint: {
    fontSize: 11,
    marginTop: -5,
    marginBottom: 12,
  },
  addButton: {
    backgroundColor: '#392F1B',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  cancelButton: {
    padding: 12,
    alignItems: 'center',
  },
  cancelText: {
    color: GOLD,
    fontWeight: 'bold',
  },
  message: {
    fontSize: 12,
    marginTop: 12,
  },
  reminderCard: {
    borderRadius: 15,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reminderContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: GOLD,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkedBox: {
    backgroundColor: GOLD,
  },
  checkmark: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  reminderInfo: {
    flex: 1,
  },
  reminderTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  completedText: {
    textDecorationLine: 'line-through',
    opacity: 0.55,
  },
  dateText: {
    fontSize: 12,
    marginTop: 5,
  },
  status: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 5,
  },
  actions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  editButton: {
    backgroundColor: '#FFF2D7',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  editText: {
    color: '#9B6B13',
    fontWeight: '700',
    fontSize: 12,
  },
  deleteButton: {
    backgroundColor: '#FCE8E8',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  deleteText: {
    color: '#C0392B',
    fontWeight: '700',
    fontSize: 12,
  },
  empty: {
    textAlign: 'center',
    padding: 25,
  },
  footer: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 12,
  },
});
