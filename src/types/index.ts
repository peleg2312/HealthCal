/**
 * Core domain types. Everything persisted locally and synced to the backend
 * is one of these records. All quantities are stored in metric (kg, cm, ml,
 * kcal, grams); unit conversion happens only at the display edge.
 */

export type ISODate = string; // 'YYYY-MM-DD' in the user's local calendar
export type ISODateTime = string; // full ISO-8601 timestamp

export type Sex = 'male' | 'female';
export type UnitSystem = 'metric' | 'imperial';
export type ThemePreference = 'system' | 'light' | 'dark' | 'blossom';
/**
 * A look added after the four preferences above. Stored in `Settings.look`, never in
 * `Settings.theme`, so an older copy of the app (which knows only the four) still draws a
 * palette: it reads `theme`, which holds the look's fallback ('light' or 'dark'). The rules are
 * in src/theme/resolve.ts.
 */
export type ThemeLook = 'butter' | 'honey' | 'java' | 'raspberry';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type GoalType = 'lose' | 'maintain' | 'gain';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/** Base fields carried by every synced record. */
export interface SyncedRecord {
  id: string;
  /** Last local modification, used for last-write-wins sync. */
  updatedAt: ISODateTime;
  /** Soft delete so removals propagate to other devices. */
  deleted?: boolean;
}

// ---------------------------------------------------------------- profile

export interface MacroSplit {
  /** Fractions of total calories, summing to 1. */
  protein: number;
  carbs: number;
  fat: number;
}

/** Where a workout's added calories go: its own day, or shared over that day and the six after it (`@/lib/exerciseBudget`). */
export type ExerciseSpread = 'day' | 'week';

export interface Profile {
  name: string;
  sex: Sex;
  birthDate: ISODate;
  heightCm: number;
  /** Latest known body weight; kept in step with the newest WeightEntry. */
  weightKg: number;
  /** Optional body fat %, unlocks lean-mass based formulas. */
  bodyFatPct?: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  targetWeightKg?: number;
  /** Desired weekly change in kg (positive number; direction comes from goal). */
  weeklyRateKg: number;
  units: UnitSystem;
  /** Manual overrides. When unset the calculation engine decides. */
  calorieTargetOverride?: number;
  macroSplitOverride?: MacroSplit;
  waterGoalMlOverride?: number;
  /** Whether logged exercise adds calories back to the daily budget. */
  eatBackExercise: boolean;
  /** How added workout calories are placed; absent = 'day'. Only read when eatBackExercise is true. */
  exerciseSpread?: ExerciseSpread;
  /** A drink logged as food in the diary also adds its volume to Water; absent = on (src/features/drinks/diary.ts). */
  diaryDrinksInWater?: boolean;
  /** Closed periods with the rule each had; written only by a Goals save (withRuleChange). */
  exerciseRuleHistory?: { until: ISODate; rule: 'day' | 'week' | 'off' }[];
  /** Use the adaptive (data-driven) expenditure estimate once it is reliable. */
  useAdaptiveTdee: boolean;
  onboardedAt?: ISODateTime;
  updatedAt: ISODateTime;
}

// ------------------------------------------------------------------ food

export interface Nutrients {
  kcal: number;
  protein: number; // g
  carbs: number; // g
  fat: number; // g
  fiber?: number; // g
  sugar?: number; // g
  satFat?: number; // g
  sodium?: number; // mg
}

export type FoodSource = 'builtin' | 'usda' | 'openfoodfacts' | 'custom' | 'ai' | 'quick';

export interface Serving {
  label: string; // e.g. '1 cup', '1 medium', '100 g'
  grams: number;
}

/** A food definition (database item), nutrients are per 100 g (or 100 ml). */
export interface Food {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  per100g: Nutrients;
  servings: Serving[];
  source: FoodSource;
  /** True for lab/label-sourced data, false for crowd-sourced entries. */
  verified: boolean;
  /** The USDA FoodData Central record a bundled food's values were checked against. */
  fdcId?: number;
  /**
   * The Israeli national nutrition database (Tzameret, Ministry of Health) record a bundled food's
   * values come from: its `Code` column. Carbohydrate is stored as the record's available
   * carbohydrate plus its fibre, so it is total carbohydrate like every other food.
   */
  ilCode?: number;
  category?: string;
  /**
   * Whether this is a drink, for a food that is not bundled: true or false from an online product's
   * categories or from the person's switch on their own food; absent = not known. A drink logged in
   * the diary also adds its volume to Water (src/features/drinks/diary.ts). Bundled foods never
   * carry it: their rule is the list there.
   */
  beverage?: boolean;
  /** Emoji shown in lists. */
  emoji?: string;
}

/** User-created food, synced. */
export interface CustomFood extends Food, SyncedRecord {}

/** A logged diary line. Nutrients are absolute (already scaled to the amount eaten). */
export interface FoodEntry extends SyncedRecord {
  date: ISODate;
  meal: MealType;
  name: string;
  brand?: string;
  emoji?: string;
  foodId?: string;
  source: FoodSource;
  verified: boolean;
  servingLabel: string;
  quantity: number;
  grams: number;
  nutrients: Nutrients;
  /** For AI estimates: plausible calorie range and 0..1 confidence. */
  kcalRange?: [number, number];
  confidence?: number;
  /** The definition this entry was logged from, kept so it can be re-scaled or re-logged offline. */
  food?: Food;
  loggedAt: ISODateTime;
  /** 'water': written with a water record by the water screen (src/features/drinks). Keeps it out of recents, usual foods, last portions, copies, saved meals and the logging streak. */
  via?: 'water';
}

export interface SavedMealItem {
  name: string;
  brand?: string;
  emoji?: string;
  servingLabel: string;
  quantity: number;
  grams: number;
  nutrients: Nutrients;
  food?: Food;
  source: FoodSource;
  verified: boolean;
  /** Carried along so a saved or copied estimate still reads as an estimate. */
  kcalRange?: [number, number];
  confidence?: number;
}

/** A starred food. Stored with its definition so it can be logged offline and on other devices. */
export interface FavoriteFood extends SyncedRecord {
  food: Food;
}

export interface SavedMeal extends SyncedRecord {
  name: string;
  items: SavedMealItem[];
  /** How many servings the items make together. Logging one serving adds the total divided by this. Default 1. */
  servings?: number;
  /**
   * When it was starred (ISO time); absent is not a favourite. Written only through `withFavorite`
   * (`@/features/food/favorites`). An older copy keeps it untouched: every saved-meal writer spreads the
   * stored record (`savedMealCompat.test.ts`).
   */
  favoriteAt?: string;
}

// -------------------------------------------------------------- activity

export type ActivityCategory =
  | 'cardio'
  | 'team'
  | 'racket'
  | 'strength'
  | 'mind'
  | 'water'
  | 'winter'
  | 'combat'
  | 'outdoor'
  | 'dance'
  | 'daily';

export type Intensity = 'light' | 'moderate' | 'vigorous';

/** 'garmin': imported from a Garmin export. 'health': read from Apple Health or Health Connect. */
export type ActivitySource = 'manual' | 'garmin' | 'health';

export interface ActivityDef {
  id: string;
  name: string;
  category: ActivityCategory;
  emoji: string;
  /** MET value per intensity from the Compendium of Physical Activities. */
  met: Record<Intensity, number>;
  /** Short description of what each intensity means for this activity. */
  intensityHint?: Partial<Record<Intensity, string>>;
  /** Whether distance is a meaningful input. */
  tracksDistance?: boolean;
  keywords?: string[];
}

export interface StrengthSet {
  reps: number;
  weightKg: number;
  done?: boolean;
}

export interface StrengthExercise {
  name: string;
  sets: StrengthSet[];
}

export interface ActivityEntry extends SyncedRecord {
  date: ISODate;
  activityId: string;
  name: string;
  emoji: string;
  category: ActivityCategory;
  intensity: Intensity;
  durationMin: number;
  met: number;
  /** Calories above resting for the session; this is what is added to the budget. */
  kcalNet: number;
  /** Total calories during the session, resting included. */
  kcalGross: number;
  /** Body weight and daily baseline the calories were calculated with, so a later edit does not use today's. */
  weightKg?: number;
  baselineKcalPerDay?: number;
  /** Where the session came from. Absent means it was entered by hand in this app. */
  source?: ActivitySource;
  /** The session's identity in the app it came from, so importing the same file twice does not add it twice. */
  externalId?: string;
  /** When the session started, where the source knows it. */
  startedAt?: ISODateTime;
  /** True when the calories were measured by a device (heart rate, power) instead of estimated from a MET table. */
  measured?: boolean;
  avgHeartRate?: number;
  /** Highest heart rate in the session, beats per minute (a device file or the health store); shown on the workout only. */
  maxHeartRate?: number;
  distanceKm?: number;
  notes?: string;
  exercises?: StrengthExercise[];
  loggedAt: ISODateTime;
}

// -------------------------------------------------------- other trackers

export type Beverage = 'water' | 'tea' | 'coffee' | 'juice' | 'milk' | 'sports' | 'other';

export interface WaterEntry extends SyncedRecord {
  date: ISODate;
  ml: number;
  beverage: Beverage;
  loggedAt: ISODateTime;
  /** What the drink was: a DRINK_CHOICES id, 'food' (picked) or 'kcal' (calories entered). Absent: logged before drinks had choices, or plain water. */
  drink?: string;
  /** The diary entry holding this drink's calories (src/features/drinks). Absent: it added no calories. */
  foodEntryId?: string;
  /**
   * The diary entry this water came from: a drink logged as food in the diary also adds its volume
   * here (src/features/drinks/diary.ts). The entry leads: it is removed with the entry and follows its
   * amount and day; deleting this record leaves the entry. Never set together with `foodEntryId`,
   * which is the other direction (a drink logged on the water screen).
   */
  fromEntryId?: string;
}

export interface WeightEntry extends SyncedRecord {
  date: ISODate;
  kg: number;
  bodyFatPct?: number;
  waistCm?: number;
  hipCm?: number;
  neckCm?: number;
  note?: string;
  /** Set only on a weigh-in read from a health store (src/features/health-sync/body.ts). Absent: entered by hand. */
  source?: 'health';
  /** The store it was read from ('file' is not written yet). */
  store?: SleepStore;
  /** The app that wrote it: a package, a bundle id, or appleOrigin()'s com.apple.health.watch/iphone/device. Never a device's or person's name. */
  origin?: string;
  /** The reading's instant, `new Date(ms).toISOString()`; compare with Date.parse. */
  measuredAt?: ISODateTime;
  /**
   * What the sync wrote. The record stays a synced one only while `kg` and
   * `bodyFatPct` still equal these (`isSyncedWeighIn`, src/features/trackers/weighInSource.ts).
   */
  syncedKg?: number;
  syncedBodyFatPct?: number;
}

/** How a night felt, 1 (poor) to 5 (great). Only ever given by the person. */
export type SleepQuality = 1 | 2 | 3 | 4 | 5;

/** Which health store a synced night was read from ('file' is the Health app's export). */
export type SleepStore = 'healthConnect' | 'healthKit' | 'file';

/** Minutes of each sleep stage in a synced night. Awake time is never counted as sleep. */
export interface SleepStages {
  light: number;
  deep: number;
  rem: number;
  awake: number;
}

/**
 * One night, one record per wake day (the id is derived from `date`).
 * Entered by hand: `date`, `hours`, `quality`. Read from a health store
 * (src/features/health-sync): `source: 'health'` with `store`, `origin`,
 * `startedAt`, `endedAt` and `stages`, and no quality until the person gives one.
 */
export interface SleepEntry extends SyncedRecord {
  /** The date the user woke up. */
  date: ISODate;
  /** Hours asleep (time awake and in bed not counted), rounded to 2 decimals when synced. */
  hours: number;
  quality?: SleepQuality;
  /** Set only on a night read from a health store. Cleared when the person changes its hours. */
  source?: 'health';
  store?: SleepStore;
  /** The app that wrote it (a package, bundle id or `com.apple.health.watch`), never a device's name. */
  origin?: string;
  /** First fall asleep and last wake, ISO instants. */
  startedAt?: ISODateTime;
  endedAt?: ISODateTime;
  /** Minutes per stage, or null when the source recorded no stages. */
  stages?: SleepStages | null;
}

/** A saved strength routine: a named list of exercises with a set count each, started in one tap. */
export interface Routine extends SyncedRecord {
  name: string;
  exercises: { name: string; sets: number }[];
  createdAt: ISODateTime;
}

/**
 * The targets a day had while it was the current day. Kept so that history is
 * judged against what applied at the time, not against today's goals.
 */
export interface DaySnapshot extends SyncedRecord {
  date: ISODate;
  /** Calorie target before exercise. */
  target: number;
  /** Expenditure estimate the target was built on. */
  tdee: number;
  eatBackExercise: boolean;
  weightKg: number;
}

export interface FastingSession extends SyncedRecord {
  start: ISODateTime;
  end?: ISODateTime;
  targetHours: number;
}

// -------------------------------------------------------------- settings

export interface ReminderSettings {
  enabled: boolean;
  /** Quiet hours in local 'HH:mm'. No reminder fires inside this window. */
  quietStart: string;
  quietEnd: string;
  water: { enabled: boolean; everyMinutes: number };
  meals: { enabled: boolean; breakfast: string; lunch: string; dinner: string };
  /** Evening check-in with calories left and what is still unlogged. */
  dailySummary: { enabled: boolean; time: string };
  weighIn: { enabled: boolean; time: string; weekdays: number[] };
  movement: { enabled: boolean; time: string };
  /**
   * The notification when a running fast reaches its goal. Absent means on (`FAST_GOAL_DEFAULT`); read only
   * with `fastGoalOn` and written only with `fastGoalPatch` (src/features/settings/reminderPlanner.ts).
   */
  fastGoal?: boolean;
}

export interface Settings {
  /** Only ever one of the four preferences: a newer look is stored in `look`, with its fallback here. */
  theme: ThemePreference;
  /**
   * A newer look ('butter', 'honey', 'java', 'raspberry'). It applies only while `theme` equals its fallback
   * ('light' for butter and honey, 'dark' for java and raspberry); choosing one of the four preferences removes
   * it. A value this version does not know is ignored. Read and write it only through
   * src/theme/resolve.ts (`resolveThemeName`, `themeChoiceOf`, `themeChoicePatch`).
   */
  look?: ThemeLook;
  reminders: ReminderSettings;
  haptics: boolean;
  celebrations: boolean;
  /** Quick-add glass sizes in ml. */
  waterPresets: number[];
  fastingTargetHours: number;
  /** Monday of the most recent week whose recap the user has opened. */
  recapSeenWeek?: ISODate;
  /** Weekly rhythm on the consistency page: days a week the user aims to log food, train and weigh in. */
  rhythmTargets?: { food: number; train: number; weigh: number };
  /** The morning page (a summary of yesterday on the first visit each morning). Undefined means on. */
  morningSummary?: boolean;
  /**
   * The last day the morning page opened by itself, for the person's other devices. Written only after
   * that morning's pull (src/features/morning/useMorningPage.ts); each device also keeps its own (seen.ts).
   */
  morningSeenDay?: ISODate;
  updatedAt: ISODateTime;
}

// ----------------------------------------------------------------- sync

export type Collection =
  | 'foodEntries'
  | 'customFoods'
  | 'savedMeals'
  | 'activities'
  | 'water'
  | 'weights'
  | 'sleep'
  | 'fasting'
  | 'favorites'
  | 'days'
  | 'routines';

// --------------------------------------------------------- AI food scan

export interface AiFoodItem {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  /** 0..1 */
  confidence: number;
}

export interface AiFoodResult {
  dish: string;
  items: AiFoodItem[];
  /** Fats that are easy to miss in a photo (oil, butter, dressing) the user should confirm. */
  hiddenFatQuestion: string | null;
  /** Free-text caveat, e.g. 'portion hard to judge without a reference object'. */
  note: string | null;
  model: string;
  demo?: boolean;
}

// ------------------------------------------------- friends: meals shown
// Not synced records: they live on the server behind functions
// (supabase/migrations/20261201000000_friends_meals.sql) and are read through
// @/services/friends. The wire format is cleaned by @/services/friendsWire.

/** Where a shown food's numbers come from: the app's source kinds (`SourceKind` in @/features/food/helpers). */
export type SharedFoodSource = FoodSource | 'typical';

/**
 * One food of a meal shown to friends, exactly as they receive it. Nothing else is ever
 * part of it: no macros, notes, record ids, times, nor the day's total or budget.
 */
export interface SharedMealItem {
  /** The food's name as logged (at most 60 characters); a friend's phone draws it with displayFoodName. */
  name: string;
  emoji?: string;
  /** The portion as the sharer's phone wrote it, e.g. "1 breast · 172 g" (at most 40 characters). */
  portion: string;
  source: SharedFoodSource;
  /** A bundled food's id (b_...), only for bundled sources, so a friend can log the same food. */
  foodId?: string;
  /** A scanned product's barcode (6 to 14 digits). */
  barcode?: string;
  /** The entry's serving label, quantity and grams, for "Add to my diary". */
  serving?: string;
  quantity?: number;
  grams?: number;
  /** Only when the sharer switched calories on for this meal: whole kcal, and an estimate's range. */
  kcal?: number;
  kcalLow?: number;
  kcalHigh?: number;
}

/** A meal shown to friends: one meal of one day. `ref` is opaque (made by the server), never a record id. */
export interface SharedMeal {
  ref: string;
  /** The day in the sharer's calendar. */
  day: ISODate;
  meal: MealType;
  items: SharedMealItem[];
  showKcal: boolean;
}

/** A friend as the Friends screens name them. */
export interface FriendPerson {
  userId: string;
  displayName: string;
  avatar: string;
}

/** One of the user's own meals showing now. */
export interface MySharedMeal extends SharedMeal {
  shownAt: ISODateTime;
  /** It leaves by itself then: 7 days after it was first shown. */
  expiresAt: ISODateTime;
  /** The friends it is shown to (current friends only). */
  viewers: FriendPerson[];
  /** How many friends cheered it. */
  cheers: number;
}

/** A friend's meal in the feed. Never who else sees it, who else cheered it, or when it was shown. */
export interface FeedMeal extends SharedMeal, FriendPerson {
  kind: 'meal';
  /** Whether this user cheered it. */
  cheered: boolean;
}

/** A friend's shared workout in the feed (the same data as their week summary). */
export interface FeedWorkout extends FriendPerson {
  kind: 'workout';
  /** The workout's opaque reference, as cheers carry it. */
  ref: string;
  day: ISODate;
  name: string;
  emoji: string;
  minutes: number;
  distanceKm?: number;
  cheered: boolean;
}

/** What friends chose to show this user, newest first. */
export type FeedItem = FeedMeal | FeedWorkout;

/** The user's meal settings, kept on the server with their friends card. */
export interface MealSettings {
  /** Meal types shown by themselves as they are logged ("Always show these meals"); none by default. */
  auto: MealType[];
  /** Calories shown with meals by default (off by default). */
  kcal: boolean;
  /** Friends' meals in my feed (on by default). */
  see: boolean;
}

// ------------------------------------------------- friends: doing things together
// Not synced records: they live on the server behind functions
// (supabase/migrations/20261202000000_friends_together.sql) and are read through
// @/services/friends. The wire format is cleaned by @/services/friendsWire.

/** What a circle's cup holds: active minutes (guidelineMinutes) or days with food logged. */
export type TogetherKind = 'minutes' | 'days';

/** Someone who joined a circle. Never a figure of their own. */
export interface TogetherMember extends FriendPerson {
  me: boolean;
}

/** A circle's week: its target and the total everyone poured in. */
export interface TogetherWeek {
  /** Monday of the week. */
  week: ISODate;
  target: number;
  total: number;
}

/** "Together this week": the circle the user is in. Only the circle's total, never one person's. */
export interface TogetherCircle extends TogetherWeek {
  id: string;
  kind: TogetherKind;
  /** Null in the circle's first week. */
  lastWeek: TogetherWeek | null;
  /** Who joined, by name. */
  members: TogetherMember[];
  /** Friends the user invited who have not joined (a decline looks the same). */
  asked: string[];
}

/** An invitation to a circle. */
export interface TogetherInvite {
  id: string;
  kind: TogetherKind;
  target: number;
  from: FriendPerson;
  members: FriendPerson[];
  createdAt: ISODateTime;
}

/** One day of a logging buddy's week: how many of the two logged anything (null before the pair or still to come). */
export interface BuddyDay {
  day: ISODate;
  count: 0 | 1 | 2 | null;
}

/** A logging buddy: together, or asked by the user and waiting (a decline looks the same). */
export type Buddy = FriendPerson &
  (
    | {
        status: 'together';
        /** The first day the pair counts. */
        since: ISODate;
        /** Monday to Sunday of the user's week. */
        week: BuddyDay[];
        /** Days both logged in a row; one missed day a week is kept. */
        run: number;
        /** A missed day of this week was kept. */
        kept: boolean;
      }
    | { status: 'asked' }
  );

/** A friend asking the user to log together. */
export interface BuddyInvite extends FriendPerson {
  createdAt: ISODateTime;
}

/** The three kind notes. No free text. */
export type NoteKind = 'thinking_of_you' | 'walk_later' | 'nice_week';

export interface NoteReceived extends FriendPerson {
  id: string;
  kind: NoteKind;
  createdAt: ISODateTime;
}

/** A note the user sent today (one a day to each friend). */
export interface NoteSent {
  toUserId: string;
  kind: NoteKind;
  createdAt: ISODateTime;
}

/** What the server wants this phone to send for circles and buddies, and the day its figures are for. */
export interface SignalsWanted {
  minutes: boolean;
  logged: boolean;
  today: ISODate | null;
}

/** A saved meal or recipe shown to friends: a name and foods, never a day. */
export interface SharedSavedMeal {
  ref: string;
  name: string;
  items: SharedMealItem[];
  showKcal: boolean;
  /** How many servings the foods make (a recipe); absent is one. */
  servings?: number;
}

/** A friend's saved meal or recipe shown to the user. */
export interface FeedSavedMeal extends SharedSavedMeal, FriendPerson {
  kind: 'saved_meal';
  cheered: boolean;
}

/** One of the user's own saved meals showing now. */
export interface MySharedSavedMeal extends SharedSavedMeal {
  shownAt: ISODateTime;
  expiresAt: ISODateTime;
  viewers: FriendPerson[];
  cheers: number;
}
