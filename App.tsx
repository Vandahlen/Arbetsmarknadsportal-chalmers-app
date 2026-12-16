// ==========================================
// App.tsx 
// (Read-Only, Dark Mode, Bilingual, React Nav, Auto-Filter & Dynamic Tabs)
// ==========================================

import 'react-native-url-polyfill/auto';
import React, { useState, useEffect, useCallback, useMemo, createContext, useContext } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, Image, Linking,
  FlatList, ScrollView, StatusBar, ActivityIndicator
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator, NativeStackScreenProps } from '@react-navigation/native-stack';

// Import our new hotswappable Database Adapter
import { createSupabaseListingsRepository, type IListingsRepository, type Listing } from './services/DatabaseAdapter';
import { formatDate } from './services/formatDate';

// The host app can pass its own IListingsRepository (any backend) as
// <App repository={...} />. Supabase is only the default, created on
// first use so a host without Supabase config never touches it.
const RepositoryContext = createContext<IListingsRepository | null>(null);

// The student's programme code (e.g. 'D', 'IT'), passed in by the host as
// <App program="D" />. null = unknown (no signed-in student): the feed then
// shows every listing and no programme committee tab.
const ProgramContext = createContext<string | null>(null);
import {
  ChalmersSearchField,
  FlagUK,
  FlagSE,
  ThemeProvider,
  useTheme,
  colors,
  typography,
  radii,
  ChalmersBackground,
} from 'kar-ui-kit';

// --- 1. TYPES, THEME & DYNAMIC MAPPINGS ---

const PROGRAM_COMMITTEES: Record<string, string> = {
  'D': 'DAG', 'IT': 'snIT', 'F': 'FARM', 'M': 'MARM',
  'V': 'VARB', 'Z': 'ZARM', 'K': 'KARM', 'I': 'IARM', 'E': 'E-ARM', 
};

const getCommitteeName = (program: string) => 
  PROGRAM_COMMITTEES[program.toUpperCase()] || `${program.toUpperCase()}-ARM`;

const CATEGORY_ALIASES: Record<string, string[]> = {
  Examensarbete: ['examensarbete', 'thesis'],
  Mentorskap: ['mentorskap', 'mentorship'],
  Jobb: ['jobb', 'job'],
  // 'event' is the db type value chalmers-admin writes for the "Event /
  // Kommitté" option - without this alias, admin-created events never
  // matched the CHARM tab and could never appear anywhere in the feed.
  CHARM: ['charm', 'event'],
};

const normalizeCategory = (value: string): string => {
  const normalizedValue = value.trim().toLowerCase();
  for (const [category, aliases] of Object.entries(CATEGORY_ALIASES)) {
    if (aliases.some(alias => normalizedValue.includes(alias))) {
      return category;
    }
  }
  return value.trim(); 
};

export type RootStackParamList = {
  Feed: undefined;
  Detail: { listing: Listing };
};



// --- 2. BILINGUAL SUPPORT (i18n Context) ---
const translations = {
  en: {
    title: 'Job Market', search: 'Search keywords, programs, location...',
    about: 'About the Role', apply: 'Apply externally', back: 'Back',
    deadline: 'DEADLINE', term: 'TERM', location: 'LOCATION', applyBy: 'Apply by',
    empty: 'No listings here right now.', langToggle: 'SV',
    emptySearch: 'No listings match your search.', clearSearch: 'Clear search',
    otherTabs: 'There are listings under:', pullToRefresh: 'Pull down to check for new ones.',
    langToggleLabel: 'Byt språk till svenska',
    loadError: 'Could not load listings. Check your connection and try again.', retry: 'Try again',
    categories: { Examensarbete: 'Thesis', Mentorskap: 'Mentorship', Jobb: 'Job', CHARM: 'CHARM' } as Record<string, string>
  },
  sv: {
    title: 'Arbetsmarknad', search: 'Sök nyckelord, program, plats...',
    about: 'Om Rollen', apply: 'Ansök externt', back: 'Tillbaka',
    deadline: 'DEADLINE', term: 'TERMIN', location: 'PLATS', applyBy: 'Sista dag',
    empty: 'Inga annonser här just nu.', langToggle: 'EN',
    emptySearch: 'Inga annonser matchar din sökning.', clearSearch: 'Rensa sökningen',
    otherTabs: 'Det finns annonser under:', pullToRefresh: 'Dra nedåt för att leta efter nya.',
    langToggleLabel: 'Switch language to English',
    loadError: 'Kunde inte hämta annonserna. Kontrollera din anslutning och försök igen.', retry: 'Försök igen',
    categories: { Examensarbete: 'Examensarbete', Mentorskap: 'Mentorskap', Jobb: 'Jobb', CHARM: 'CHARM' } as Record<string, string>
  }
};

type Language = 'en' | 'sv';
const I18nContext = createContext({
  t: translations.en, lang: 'en' as Language, toggleLang: () => {},
});

// --- 3. CUSTOM HOOK (UI-Agnostic Fetching) ---
const useListings = () => {
  const repository = useContext(RepositoryContext)!;
  const [listings, setListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  // quiet = pull-to-refresh: keeps the current list on screen, and on
  // failure keeps it instead of swapping to the error view.
  const loadData = useCallback(async (quiet = false) => {
    if (quiet) setIsRefreshing(true);
    else setIsLoading(true);
    try {
      setListings(await repository.fetchAllListings());
      setError(false);
    } catch (err) {
      // The raw message is for developers; students get a plain one.
      console.warn('Listings fetch failed', err);
      if (!quiet) setError(true);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [repository]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return { listings, isLoading, isRefreshing, error, refreshListings: loadData };
};

// --- 4. SCREENS ---
type FeedProps = NativeStackScreenProps<RootStackParamList, 'Feed'>;
type DetailProps = NativeStackScreenProps<RootStackParamList, 'Detail'>;

const FeedScreen: React.FC<FeedProps> = ({ navigation }) => {
  const { listings, isLoading, isRefreshing, error, refreshListings } = useListings();
  const [activeTab, setActiveTab] = useState<string>('Examensarbete');
  const [searchQuery, setSearchQuery] = useState('');
  
  const { t, lang, toggleLang } = useContext(I18nContext);
  const theme = useTheme();

  const userProgram = useContext(ProgramContext);

  const dynamicTabs = useMemo(() => {
    const tabs = ['Examensarbete', 'Mentorskap', 'Jobb', 'CHARM'];
    return userProgram ? [...tabs, getCommitteeName(userProgram)] : tabs;
  }, [userProgram]);

  // The student's listings, any tab, no search.
  const forProgram = useMemo(
    () => listings.filter(item =>
      !userProgram || item.programs?.some(p => p.toLowerCase() === userProgram.toLowerCase())),
    [listings, userProgram],
  );
  const inTab = (tab: string) =>
    forProgram.filter(item => normalizeCategory(item.category).toLowerCase() === tab.toLowerCase());

  const filteredData = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return forProgram.filter(item =>
      normalizeCategory(item.category).toLowerCase() === activeTab.toLowerCase() &&
      (item.title.toLowerCase().includes(q) || item.company.toLowerCase().includes(q)));
  }, [forProgram, activeTab, searchQuery]);

  // Say why the list is empty and offer the way out: clear the search, or
  // the other tabs that do have listings.
  const otherTabs = dynamicTabs
    .filter(tab => tab !== activeTab)
    .map(tab => [tab, inTab(tab).length] as const)
    .filter(([, n]) => n > 0);
  const emptyLink = [styles.paragraph1, styles.emptyLink, { color: theme.primary }];
  const emptyNote = [styles.paragraph1, styles.emptyNote, { color: theme.subText }];
  const emptyView = (
    <View style={styles.emptyBox}>
      <Text style={[styles.paragraph1, styles.emptyText, { color: theme.subText }]}>
        {searchQuery && inTab(activeTab).length > 0 ? t.emptySearch : t.empty}
      </Text>
      {searchQuery ? (
        <TouchableOpacity onPress={() => setSearchQuery('')} accessibilityRole="button">
          <Text style={emptyLink}>{t.clearSearch}</Text>
        </TouchableOpacity>
      ) : otherTabs.length > 0 ? (
        <>
          <Text style={emptyNote}>{t.otherTabs}</Text>
          {otherTabs.map(([tab, n]) => (
            <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} accessibilityRole="button">
              <Text style={emptyLink}>{`${t.categories[tab] || tab} (${n})`}</Text>
            </TouchableOpacity>
          ))}
        </>
      ) : (
        <Text style={emptyNote}>
          {t.pullToRefresh}
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: theme.text }]}>{t.title}</Text>
        <TouchableOpacity
          onPress={toggleLang}
          style={styles.langToggle}
          accessibilityRole="button"
          accessibilityLabel={t.langToggleLabel}
        >
          <FlagUK style={lang !== 'en' ? styles.langFlagInactive : undefined} />
          <FlagSE style={lang !== 'sv' ? styles.langFlagInactive : undefined} />
        </TouchableOpacity>
      </View>

      <View style={{ borderBottomWidth: 1, borderBottomColor: theme.border, marginBottom: 16 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScrollContent}>
          {dynamicTabs.map((tab) => (
            <TouchableOpacity 
              key={tab} 
              style={[styles.tabButton, activeTab === tab && { borderBottomColor: theme.primary, borderBottomWidth: 2 }]}
              onPress={() => setActiveTab(tab)}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === tab }}
            >
              <Text style={[styles.tabText, { color: activeTab === tab ? theme.primary : theme.subText }]}>
                {t.categories[tab] || tab}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ChalmersSearchField
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder={t.search}
        style={styles.searchContainer}
      />

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={[styles.paragraph1, { color: theme.text, textAlign: 'center', marginBottom: 16 }]}>
            {t.loadError}
          </Text>
          <TouchableOpacity onPress={() => refreshListings()} accessibilityRole="button">
            <Text style={[styles.paragraph1, { color: theme.primary, fontWeight: '600' }]}>{t.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredData}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          refreshing={isRefreshing}
          onRefresh={() => refreshListings(true)}
          ListEmptyComponent={emptyView}
          renderItem={({ item }) => {
            const displayTitle = lang === 'en' && item.titleEn ? item.titleEn : item.title;
            return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={() => navigation.navigate('Detail', { listing: item })}
              accessibilityRole="button"
              accessibilityLabel={[displayTitle, item.company, item.deadline && `${t.deadline} ${formatDate(item.deadline, lang)}`]
                .filter(Boolean)
                .join(', ')}
            >
              {item.logoUrl ? (
                <Image source={{ uri: item.logoUrl }} style={styles.logoPlaceholder} />
              ) : (
                <View style={[styles.logoPlaceholder, { backgroundColor: item.logoColor }]} />
              )}
              <View style={styles.cardContent}>
                <Text style={[styles.heading2, { color: theme.text }]} numberOfLines={2}>{displayTitle}</Text>
                <Text style={[styles.subheading1, { color: theme.subText }]}>{item.company}</Text>
                {item.deadline ? (
                  <Text style={[styles.caption1, { color: theme.subText }]}>
                    {`${t.applyBy} ${formatDate(item.deadline, lang)}`}
                  </Text>
                ) : null}
                <View style={styles.tagContainer}>
                  {item.programs?.map((prog, idx) => (
                    <Text key={idx} style={[styles.label, { color: colors.orange }]}>{prog.toUpperCase()}</Text>
                  ))}
                </View>
              </View>
            </TouchableOpacity>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
};

const DetailScreen: React.FC<DetailProps> = ({ route, navigation }) => {
  const { listing } = route.params;
  const { t, lang } = useContext(I18nContext);
  const theme = useTheme();

  const displayTitle = lang === 'en' && listing.titleEn ? listing.titleEn : listing.title;
  const displayDescription = lang === 'en' && listing.descriptionEn ? listing.descriptionEn : listing.description;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.secondaryButton}
          accessibilityRole="button"
          accessibilityLabel={t.back}
        >
          <Text style={[styles.secondaryButtonText, { color: theme.primary }]}>← {t.back}</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.detailScrollContent}>
        {listing.coverUrl ? (
          <Image source={{ uri: listing.coverUrl }} style={styles.coverPhotoPlaceholder} />
        ) : (
          <View style={[styles.coverPhotoPlaceholder, { backgroundColor: listing.coverColor || theme.border }]} />
        )}
        <View style={styles.detailHeaderLayout}>
           {listing.logoUrl ? (
             <Image source={{ uri: listing.logoUrl }} style={[styles.detailLogoPlaceholder, { borderColor: theme.background }]} />
           ) : (
             <View style={[styles.detailLogoPlaceholder, { backgroundColor: listing.logoColor, borderColor: theme.background }]} />
           )}
           <View style={styles.detailHeaderContent}>
             <Text style={[styles.heading1, { color: theme.text }]}>{displayTitle}</Text>
             <Text style={[styles.subheading1, { color: theme.subText, marginTop: 4 }]}>{listing.company}</Text>
           </View>
        </View>

        <View style={[styles.metaContainer, { backgroundColor: theme.inputBg }]}>
          <View style={styles.metaItem}>
            <Text style={[styles.caption2, { color: theme.subText }]}>{t.deadline}</Text>
            <Text style={[styles.caption1, { color: theme.text }]}>{formatDate(listing.deadline, lang)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={[styles.caption2, { color: theme.subText }]}>{t.term}</Text>
            <Text style={[styles.caption1, { color: theme.text }]}>{listing.term}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={[styles.caption2, { color: theme.subText }]}>{t.location}</Text>
            <Text style={[styles.caption1, { color: theme.text }]}>{listing.location}</Text>
          </View>
        </View>

        <Text style={[styles.heading2, { color: theme.text }]}>{t.about}</Text>
        <Text style={[styles.paragraph1, { color: theme.text }]}>{displayDescription}</Text>

        <View style={styles.spacer} />
        {listing.applicationUrl ? (
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: theme.primary }]}
            onPress={() => Linking.openURL(listing.applicationUrl!)}
            accessibilityRole="link"
          >
            <Text style={styles.primaryButtonText}>{t.apply}</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

// --- 5. NAVIGATION ORCHESTRATOR ---
const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App({
  repository,
  program = null,
  lang: hostLang,
}: {
  repository?: IListingsRepository;
  program?: string | null;
  /** The host's language. When set, it wins over the in-app toggle. */
  lang?: Language;
} = {}) {
  const listingsRepository = useMemo(
    () => repository ?? createSupabaseListingsRepository(),
    [repository],
  );
  const [ownLang, setLang] = useState<Language>('sv');
  const lang = hostLang ?? ownLang;
  const toggleLang = () => setLang(prev => prev === 'en' ? 'sv' : 'en');
  
  return (
    <RepositoryContext.Provider value={listingsRepository}>
    <ProgramContext.Provider value={program}>
    <I18nContext.Provider value={{ t: translations[lang], lang, toggleLang }}>
      <ThemeProvider section="extra">
        <ChalmersBackground>
        <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <NavigationContainer
          theme={{
            ...DefaultTheme,
            colors: { ...DefaultTheme.colors, background: 'transparent' },
          }}
        >
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Feed" component={FeedScreen} />
            <Stack.Screen name="Detail" component={DetailScreen} />
          </Stack.Navigator>
        </NavigationContainer>
        </SafeAreaProvider>
        </ChalmersBackground>
      </ThemeProvider>
    </I18nContext.Provider>
    </ProgramContext.Provider>
    </RepositoryContext.Provider>
  );
}

// --- 6. BASE STYLESHEET ---
const styles = StyleSheet.create({
  emptyBox: { alignItems: 'center', paddingTop: 32 },
  emptyText: { textAlign: 'center' },
  emptyNote: { textAlign: 'center', marginTop: 12 },
  emptyLink: { fontWeight: '600', marginTop: 12 },
  container: { flex: 1 },
  title: { ...typography.title },
  heading1: { ...typography.heading1 },
  heading2: { ...typography.heading2, marginBottom: 4 },
  subheading1: { ...typography.subheading1, marginBottom: 8 },
  caption1: { ...typography.caption1, marginTop: 4 },
  caption2: { ...typography.caption2 },
  label: { ...typography.label, marginRight: 8, marginTop: 4 },
  paragraph1: { ...typography.paragraph1, marginTop: 8 },
  paragraph2: { ...typography.paragraph2, lineHeight: 20 },
  primaryButton: { borderRadius: radii.button, paddingVertical: 14, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
  primaryButtonText: { ...typography.heading2, color: colors.white },
  secondaryButton: { paddingVertical: 8, paddingHorizontal: 0 },
  secondaryButtonText: { ...typography.paragraph1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  langToggle: { flexDirection: 'row', gap: 6, paddingVertical: 8, paddingHorizontal: 4 },
  langFlagInactive: { opacity: 0.35 },
  spacer: { height: 32 },
  
  tabScrollContent: { paddingHorizontal: 20, paddingBottom: 0 },
  tabButton: { paddingVertical: 12, marginRight: 24 },
  tabText: { ...typography.heading2, fontSize: 13 },

  searchContainer: { marginHorizontal: 20, marginBottom: 16 },
  listContainer: { paddingHorizontal: 20, paddingBottom: 40 },
  card: { flexDirection: 'row', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, alignItems: 'center' },
  logoPlaceholder: { width: 48, height: 48, borderRadius: 8, marginRight: 16 },
  cardContent: { flex: 1 },
  tagContainer: { flexDirection: 'row', flexWrap: 'wrap' },
  metaContainer: { flexDirection: 'row', justifyContent: 'space-between', borderRadius: 8, padding: 16, marginBottom: 24 },
  metaItem: { flex: 1 },
  detailScrollContent: { padding: 20, paddingBottom: 60 },
  coverPhotoPlaceholder: { height: 160, borderRadius: 12, marginBottom: -30 },
  detailHeaderLayout: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 24, paddingHorizontal: 12 },
  detailLogoPlaceholder: { width: 72, height: 72, borderRadius: 12, borderWidth: 3, marginRight: 16 },
  detailHeaderContent: { flex: 1, paddingBottom: 4 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
});