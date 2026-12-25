
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAppTheme } from '../components/theme-context';

type BusinessProfile = {
  ownerName: string;
  businessName: string;
  category: string;
  description: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  gstNumber: string;
  openingTime: string;
  closingTime: string;
  photoUri: string | null;
};

type Preferences = {
  notifications: boolean;
  voiceAlerts: boolean;
  language: string;
};

const PROFILE_KEY = '@vyapar_voice/profile';
const PREFERENCES_KEY = '@vyapar_voice/profile_preferences';

const EMPTY_PROFILE: BusinessProfile = {
  ownerName: '',
  businessName: '',
  category: '',
  description: '',
  phone: '',
  email: '',
  address: '',
  website: '',
  gstNumber: '',
  openingTime: '09:00 AM',
  closingTime: '09:00 PM',
  photoUri: null,
};

const DEFAULT_PREFERENCES: Preferences = {
  notifications: true,
  voiceAlerts: true,
  language: 'English',
};

const LANGUAGES = [
  'English',
  'Hindi',
  'Punjabi',
  'Urdu',
  'Bengali',
  'Gujarati',
  'Marathi',
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
];

export default function ProfileScreen() {
  const { darkMode, toggleDarkMode, colors } = useAppTheme();

  const [profile, setProfile] =
    useState<BusinessProfile>(EMPTY_PROFILE);

  const [preferences, setPreferences] =
    useState<Preferences>(DEFAULT_PREFERENCES);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [showLanguages, setShowLanguages] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [savedProfile, savedPreferences] = await Promise.all([
          AsyncStorage.getItem(PROFILE_KEY),
          AsyncStorage.getItem(PREFERENCES_KEY),
        ]);

        if (savedProfile) {
          setProfile({
            ...EMPTY_PROFILE,
            ...JSON.parse(savedProfile),
          });
        }

        if (savedPreferences) {
          setPreferences({
            ...DEFAULT_PREFERENCES,
            ...JSON.parse(savedPreferences),
          });
        }
      } catch (error) {
        console.error('Profile loading error:', error);
        setMessage('Some saved settings could not be loaded.');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  function updateField(
    field: keyof BusinessProfile,
    value: string | null
  ) {
    setProfile((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function choosePhoto() {
    try {
      if (Platform.OS !== 'web') {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          setMessage('Please allow gallery access to select a photo.');
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        setProfile((current) => ({
          ...current,
          photoUri: result.assets[0].uri,
        }));
        setMessage('Photo selected. Save your profile to keep it.');
      }
    } catch (error) {
      console.error('Photo picker error:', error);
      setMessage('Unable to open gallery. Please try again.');
    }
  }

  async function saveProfile() {
    const phone = profile.phone.trim();
    const email = profile.email.trim();

    if (
      phone &&
      !/^[+0-9 ()-]{7,20}$/.test(phone)
    ) {
      setMessage('Please enter a valid contact number.');
      return;
    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      setMessage('Please enter a valid email address.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      await AsyncStorage.setItem(
        PROFILE_KEY,
        JSON.stringify(profile)
      );

      setMessage('Your business profile has been saved successfully.');
    } catch (error) {
      console.error('Profile save error:', error);
      setMessage('Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function updatePreference(
    field: keyof Preferences,
    value: boolean | string
  ) {
    const previous = preferences;

    const updated = {
      ...preferences,
      [field]: value,
    };

    setPreferences(updated);

    try {
      await AsyncStorage.setItem(
        PREFERENCES_KEY,
        JSON.stringify(updated)
      );

      setMessage('Preference saved.');
    } catch (error) {
      setPreferences(previous);
      console.error('Preference save error:', error);
      setMessage('Could not save this preference.');
    }
  }

  function renderField(
    label: string,
    field: keyof BusinessProfile,
    placeholder: string,
    options: {
      multiline?: boolean;
      keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'url';
      autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
    } = {}
  ) {
    return (
      <View style={styles.fieldWrap} key={field}>
        <Text style={[styles.label, { color: colors.text }]}>
          {label}
        </Text>

        <TextInput
          value={String(profile[field] ?? '')}
          onChangeText={(value) => updateField(field, value)}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          multiline={options.multiline}
          keyboardType={options.keyboardType ?? 'default'}
          autoCapitalize={options.autoCapitalize ?? 'sentences'}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: darkMode ? '#211E32' : '#F8F8FC',
              borderColor: colors.border,
              minHeight: options.multiline ? 85 : 48,
              textAlignVertical: options.multiline ? 'top' : 'center',
            },
          ]}
        />
      </View>
    );
  }

  if (loading) {
    return (
      <View
        style={[
          styles.loading,
          { backgroundColor: colors.background },
        ]}
      >
        <ActivityIndicator size="large" color="#7653D6" />
        <Text style={{ color: colors.muted, marginTop: 12 }}>
          Loading your profile...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.tag}>VYAPAR VOICE / ACCOUNT</Text>

        <Text style={[styles.title, { color: colors.text }]}>
          Settings & Profile
        </Text>

        <Text style={[styles.subtitle, { color: colors.muted }]}>
          Manage your business identity and app preferences.
        </Text>

        {/* PROFILE CARD */}

        <View style={styles.profileCard}>
          <Pressable onPress={choosePhoto} style={styles.avatarButton}>
            {profile.photoUri ? (
              <Image
                source={{ uri: profile.photoUri }}
                style={styles.avatarImage}
              />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(profile.ownerName.trim() ||
                    profile.businessName.trim() ||
                    'V').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={styles.cameraBadge}>
              <Text style={styles.cameraText}>+</Text>
            </View>
          </Pressable>

          <Text style={styles.profileName}>
            {profile.businessName.trim() || 'Your Business Name'}
          </Text>

          <Text style={styles.profileSub}>
            {profile.ownerName.trim() || 'Business Owner'}
          </Text>

          <Text style={styles.member}>BUSINESS PROFILE</Text>

          <Pressable
            onPress={choosePhoto}
            style={styles.photoButton}
          >
            <Text style={styles.photoButtonText}>
              {profile.photoUri ? 'Change Photo' : 'Add Photo From Gallery'}
            </Text>
          </Pressable>

          {profile.photoUri && (
            <Pressable
              onPress={() => {
                updateField('photoUri', null);
                setMessage('Photo removed. Save your profile to confirm.');
              }}
            >
              <Text style={styles.removePhoto}>Remove Photo</Text>
            </Pressable>
          )}
        </View>

        {/* BUSINESS DETAILS */}

        <View style={styles.sectionHeading}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Business Information
          </Text>

          <Text style={[styles.sectionHint, { color: colors.muted }]}>
            Add your business and contact details.
          </Text>
        </View>

        <View style={[styles.formCard, { backgroundColor: colors.card }]}>
          {renderField(
            'Business Name',
            'businessName',
            'e.g. Sharma General Store'
          )}

          {renderField(
            'Owner / Contact Person',
            'ownerName',
            'Your full name'
          )}

          {renderField(
            'Business Category',
            'category',
            'e.g. Grocery, Clothing, Electronics'
          )}

          {renderField(
            'About Your Business',
            'description',
            'Write a short description',
            { multiline: true }
          )}

          {renderField(
            'Contact Number',
            'phone',
            'Enter phone number',
            { keyboardType: 'phone-pad' }
          )}

          {renderField(
            'Email Address',
            'email',
            'business@example.com',
            {
              keyboardType: 'email-address',
              autoCapitalize: 'none',
            }
          )}

          {renderField(
            'Business Address',
            'address',
            'Shop / street / city',
            { multiline: true }
          )}

          {renderField(
            'Website (Optional)',
            'website',
            'https://example.com',
            {
              keyboardType: 'url',
              autoCapitalize: 'none',
            }
          )}

          {renderField(
            'GST Number (Optional)',
            'gstNumber',
            'Enter GSTIN',
            { autoCapitalize: 'characters' }
          )}

          <View style={styles.timeRow}>
            <View style={styles.timeField}>
              {renderField(
                'Opening Time',
                'openingTime',
                '09:00 AM'
              )}
            </View>

            <View style={styles.timeField}>
              {renderField(
                'Closing Time',
                'closingTime',
                '09:00 PM'
              )}
            </View>
          </View>

          <Pressable
            onPress={saveProfile}
            disabled={saving}
            style={[
              styles.saveButton,
              saving && { opacity: 0.7 },
            ]}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>
                Save Business Profile
              </Text>
            )}
          </Pressable>
        </View>

        {/* APP PREFERENCES */}

        <Text
          style={[
            styles.sectionTitle,
            styles.preferenceHeading,
            { color: colors.text },
          ]}
        >
          App Preferences
        </Text>

        <View style={[styles.settingCard, { backgroundColor: colors.card }]}>
          <SettingRow
            title="Dark Mode"
            subtitle="Change the appearance of your app"
            value={darkMode}
            onChange={toggleDarkMode}
            borderColor={colors.border}
            textColor={colors.text}
            mutedColor={colors.muted}
          />

          <SettingRow
            title="Notifications"
            subtitle="Receive business reminder notifications"
            value={preferences.notifications}
            onChange={(value) =>
              updatePreference('notifications', value)
            }
            borderColor={colors.border}
            textColor={colors.text}
            mutedColor={colors.muted}
          />

          <SettingRow
            title="Voice Alerts"
            subtitle="Enable spoken business alerts"
            value={preferences.voiceAlerts}
            onChange={(value) =>
              updatePreference('voiceAlerts', value)
            }
            borderColor={colors.border}
            textColor={colors.text}
            mutedColor={colors.muted}
            last
          />
        </View>

        {/* LANGUAGE */}

        <Text
          style={[
            styles.sectionTitle,
            styles.preferenceHeading,
            { color: colors.text },
          ]}
        >
          Language Settings
        </Text>

        <View style={[styles.languageCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.languageTitle, { color: colors.text }]}>
            App Language
          </Text>

          <Text style={[styles.languageSubtitle, { color: colors.muted }]}>
            Select your preferred language.
          </Text>

          <Pressable
            style={styles.languageSelector}
            onPress={() => setShowLanguages(!showLanguages)}
          >
            <Text style={styles.selectedLanguage}>
              {preferences.language}
            </Text>

            <Text style={styles.languageArrow}>
              {showLanguages ? '▲' : '▼'}
            </Text>
          </Pressable>

          {showLanguages && (
            <View style={styles.languageList}>
              {LANGUAGES.map((language) => (
                <Pressable
                  key={language}
                  onPress={() => {
                    updatePreference('language', language);
                    setShowLanguages(false);
                  }}
                  style={[
                    styles.languageOption,
                    preferences.language === language &&
                      styles.selectedLanguageOption,
                  ]}
                >
                  <Text
                    style={[
                      styles.languageOptionText,
                      preferences.language === language &&
                        styles.selectedLanguageOptionText,
                    ]}
                  >
                    {language}
                  </Text>

                  {preferences.language === language && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </Pressable>
              ))}
            </View>
          )}

          <Text style={[styles.languageNote, { color: colors.muted }]}>
            Your selection is saved as a preference. Full app translation
            needs to be connected separately.
          </Text>
        </View>

        {/* ACCOUNT & SUPPORT */}

        <Text
          style={[
            styles.sectionTitle,
            styles.preferenceHeading,
            { color: colors.text },
          ]}
        >
          Account & Support
        </Text>

        <View style={[styles.settingCard, { backgroundColor: colors.card }]}>
          <View style={styles.supportItem}>
            <Text style={[styles.supportTitle, { color: colors.text }]}>
              Business Information
            </Text>
            <Text style={[styles.supportSubtitle, { color: colors.muted }]}>
              Your business details are stored on this device.
            </Text>
          </View>

          <View style={[styles.supportItem, { borderTopWidth: 1, borderColor: colors.border }]}>
            <Text style={[styles.supportTitle, { color: colors.text }]}>
              Help & Support
            </Text>
            <Text style={[styles.supportSubtitle, { color: colors.muted }]}>
              VYAPAR VOICE project support.
            </Text>
          </View>

          <View style={[styles.supportItem, { borderTopWidth: 1, borderColor: colors.border }]}>
            <Text style={[styles.supportTitle, { color: colors.text }]}>
              About VYAPAR VOICE
            </Text>
            <Text style={[styles.supportSubtitle, { color: colors.muted }]}>
              Your Business, Your Voice. • Version 1.0.0
            </Text>
          </View>
        </View>

        {/* STATUS MESSAGE */}

        {message !== '' && (
          <View style={styles.messageBox}>
            <Text style={styles.messageText}>{message}</Text>
          </View>
        )}

        <View style={styles.about}>
          <Text style={styles.aboutTitle}>VYAPAR VOICE</Text>

          <Text style={[styles.aboutText, { color: colors.muted }]}>
            Your Business, Your Voice.
          </Text>

          <Text style={[styles.version, { color: colors.muted }]}>
            Project Edition • Version 1.0.0
          </Text>
        </View>

        <Text style={[styles.footer, { color: colors.muted }]}>
          Made for smarter business management.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SettingRow({
  title,
  subtitle,
  value,
  onChange,
  borderColor,
  textColor,
  mutedColor,
  last = false,
}: {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (value: boolean) => void;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  last?: boolean;
}) {
  return (
    <View
      style={[
        styles.settingRow,
        !last && {
          borderBottomWidth: 1,
          borderBottomColor: borderColor,
        },
      ]}
    >
      <View style={styles.settingInfo}>
        <Text style={[styles.settingTitle, { color: textColor }]}>
          {title}
        </Text>

        <Text style={[styles.settingSubtitle, { color: mutedColor }]}>
          {subtitle}
        </Text>
      </View>

      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#D8D8E0', true: '#7653D6' }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  content: {
    padding: 22,
    paddingTop: 58,
    paddingBottom: 44,
  },

  tag: {
    color: '#7653D6',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },

  title: {
    fontSize: 29,
    fontWeight: '800',
    marginTop: 11,
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
    marginBottom: 23,
  },

  profileCard: {
    backgroundColor: '#7653D6',
    padding: 23,
    borderRadius: 24,
    alignItems: 'center',
    marginBottom: 28,
  },

  avatarButton: {
    position: 'relative',
    marginBottom: 3,
  },

  avatar: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#E7DEFF',
  },

  avatarImage: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 3,
    borderColor: '#E7DEFF',
  },

  avatarText: {
    color: '#7653D6',
    fontSize: 37,
    fontWeight: '800',
  },

  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: 0,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#FFE59A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#7653D6',
  },

  cameraText: {
    color: '#3C2A70',
    fontSize: 20,
    fontWeight: '700',
  },

  profileName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 13,
    textAlign: 'center',
  },

  profileSub: {
    color: '#E8DEFF',
    marginTop: 5,
    fontSize: 13,
  },

  member: {
    color: '#FFE59A',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 13,
  },

  photoButton: {
    marginTop: 16,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 20,
  },

  photoButtonText: {
    color: '#6040B8',
    fontSize: 12,
    fontWeight: '800',
  },

  removePhoto: {
    color: '#F4EFFF',
    fontSize: 11,
    marginTop: 10,
    textDecorationLine: 'underline',
  },

  sectionHeading: {
    marginBottom: 13,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
  },

  sectionHint: {
    fontSize: 12,
    marginTop: 5,
  },

  formCard: {
    padding: 17,
    borderRadius: 19,
    marginBottom: 27,
  },

  fieldWrap: {
    marginBottom: 14,
  },

  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },

  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
  },

  timeRow: {
    flexDirection: 'row',
    gap: 12,
  },

  timeField: {
    flex: 1,
  },

  saveButton: {
    backgroundColor: '#7653D6',
    minHeight: 49,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  preferenceHeading: {
    marginBottom: 13,
  },

  settingCard: {
    paddingHorizontal: 16,
    borderRadius: 17,
    marginBottom: 27,
  },

  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 17,
  },

  settingInfo: {
    flex: 1,
    paddingRight: 12,
  },

  settingTitle: {
    fontSize: 14,
    fontWeight: '800',
  },

  settingSubtitle: {
    fontSize: 11,
    marginTop: 5,
  },

  languageCard: {
    padding: 17,
    borderRadius: 17,
    marginBottom: 27,
  },

  languageTitle: {
    fontSize: 14,
    fontWeight: '800',
  },

  languageSubtitle: {
    fontSize: 11,
    marginTop: 5,
  },

  languageSelector: {
    marginTop: 15,
    backgroundColor: '#7653D6',
    padding: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  selectedLanguage: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  languageArrow: {
    color: '#FFFFFF',
    fontSize: 13,
  },

  languageList: {
    marginTop: 9,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5DDF8',
  },

  languageOption: {
    paddingHorizontal: 13,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0EDF7',
  },

  selectedLanguageOption: {
    backgroundColor: '#EEE8FF',
  },

  languageOptionText: {
    color: '#333044',
    fontSize: 13,
  },

  selectedLanguageOptionText: {
    color: '#6846C3',
    fontWeight: '800',
  },

  checkmark: {
    color: '#6846C3',
    fontWeight: '800',
  },

  languageNote: {
    fontSize: 10,
    lineHeight: 16,
    marginTop: 12,
  },

  supportItem: {
    paddingVertical: 16,
  },

  supportTitle: {
    fontSize: 13,
    fontWeight: '800',
  },

  supportSubtitle: {
    fontSize: 11,
    marginTop: 5,
  },

  messageBox: {
    backgroundColor: '#EDE7FF',
    borderRadius: 12,
    padding: 13,
    marginTop: 2,
  },

  messageText: {
    color: '#5737A7',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },

  about: {
    alignItems: 'center',
    padding: 24,
    marginTop: 10,
  },

  aboutTitle: {
    color: '#7653D6',
    fontWeight: '800',
    fontSize: 19,
    letterSpacing: 2,
  },

  aboutText: {
    marginTop: 7,
  },

  version: {
    fontSize: 11,
    marginTop: 11,
  },

  footer: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 9,
  },
});
