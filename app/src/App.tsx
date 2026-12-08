import React, { useState, useEffect, useContext, createContext, useRef, useMemo } from 'react';
import {
  Bot, LayoutDashboard, Compass, Wallet, CreditCard, Calendar as CalendarIcon,
  Utensils, Plane, Stethoscope, Car, Navigation, Bell, Settings, Send, Sparkles,
  CheckCircle2, AlertTriangle, Info, ShieldCheck, Clock, MapPin, Search, Filter,
  Plus, Trash2, Edit3, ArrowRight, ChevronRight, ChevronDown, ChevronUp, RefreshCw,
  DollarSign, TrendingUp, TrendingDown, Check, X, Layers, User, Key, HelpCircle,
  ExternalLink, Menu, Zap, ShieldAlert, FileText, Calculator, HeartPulse, Train, Bus
} from 'lucide-react';

// ============================================================================
// 1. TYPES & DATA MODELS
// ============================================================================

type NavRoute =
  | 'dashboard'
  | 'concierge'
  | 'aggregator'
  | 'finance'
  | 'payments'
  | 'calendar'
  | 'restaurants'
  | 'travel'
  | 'health'
  | 'mobility'
  | 'notifications'
  | 'settings';

interface Transaction {
  id: string;
  title: string;
  category: 'Food & Dining' | 'Utilities & Bills' | 'Travel & Transit' | 'Healthcare' | 'Shopping' | 'Salary & Income';
  amount: number;
  type: 'income' | 'expense';
  date: string;
  reference?: string;
  source: 'user_data' | 'simulated_demo';
}

interface Bill {
  id: string;
  biller: string;
  category: string;
  amount: number;
  dueDate: string;
  status: 'unpaid' | 'paid';
  accountNumber: string;
  paidAt?: string;
  transactionRef?: string;
}

interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h)
  durationMinutes: number;
  category: 'Work' | 'Personal' | 'Dining' | 'Travel' | 'Health' | 'Study';
  location?: string;
  notes?: string;
  linkedModule?: string;
}

interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  dietary: 'Pure Veg' | 'Veg & Non-Veg' | 'Vegan Friendly';
  rating: number;
  avgCostForTwo: number;
  area: string;
  etaMinutes: number;
  popularDishes: { name: string; price: number; isVeg: boolean }[];
  availableSlots: string[];
}

interface RestaurantBooking {
  id: string;
  restaurantId: string;
  restaurantName: string;
  date: string;
  time: string;
  partySize: number;
  status: 'Demo Confirmed';
  confirmationCode: string;
  createdAt: string;
}

interface TravelOption {
  id: string;
  mode: 'Flight' | 'Train' | 'Express Bus';
  operator: string;
  code: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  price: number;
  seatsLeft: number;
}

interface TravelBooking {
  id: string;
  optionId: string;
  operator: string;
  mode: string;
  from: string;
  to: string;
  date: string;
  departureTime: string;
  price: number;
  pnr: string;
  status: 'Demo Ticket Issued';
}

interface Doctor {
  id: string;
  name: string;
  specialty: 'General Physician' | 'Cardiologist' | 'Dermatologist' | 'Dentist' | 'Orthopedic';
  clinic: string;
  area: string;
  experienceYears: number;
  fee: number;
  rating: number;
  slots: string[];
}

interface HealthAppointment {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  clinic: string;
  date: string;
  slot: string;
  reason: string;
  status: 'Demo Appointment Scheduled';
}

interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning';
  read: boolean;
}

interface ToolTraceStep {
  toolName: string;
  args: Record<string, any>;
  resultSummary: string;
  verified: boolean;
  timestamp: string;
}

interface PendingConfirmation {
  id: string;
  actionType: 'PAY_BILL' | 'CREATE_EVENT' | 'BOOK_RESTAURANT' | 'BOOK_TRAVEL' | 'BOOK_DOCTOR' | 'EXECUTE_EVENING_PLAN';
  title: string;
  description: string;
  details: { label: string; value: string }[];
  payload: any;
  editableSchedule?: {
    date: string;
    startTime: string;
    durationMinutes: number;
  };
  status: 'pending' | 'confirmed' | 'cancelled';
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modeUsed?: 'Smart Demo Mode' | 'Gemini AI Mode';
  toolTraces?: ToolTraceStep[];
  confirmation?: PendingConfirmation;
  isGeneralKnowledge?: boolean;
}

interface ConversationContextState {
  lastRestaurants: Restaurant[];
  selectedRestaurant: Restaurant | null;
  pendingBookingDraft: {
    date?: string;
    time?: string;
    partySize?: number;
  };
  pendingCustomActivity?: {
    title: string;
    category: CalendarEvent['category'];
    location?: string;
    date: string;
    startTime: string;
    durationMinutes: number;
  } | null;
}

// ============================================================================
// 2. INITIAL DEMO DATASET (REALISTIC DATES RELATIVE TO DEC 8, 2026)
// ============================================================================

const TODAY_STR = '2026-12-08';
const TOMORROW_STR = '2026-12-09';
const DAY_AFTER_STR = '2026-12-10';
const NEXT_WEEK_STR = '2026-12-15';

const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: 'tx-101', title: 'Monthly Tech Salary Credit', category: 'Salary & Income', amount: 115000, type: 'income', date: '2026-12-01', reference: 'NEFT-992831', source: 'user_data' },
  { id: 'tx-102', title: 'Apartment Rent - Waltair Uplands', category: 'Utilities & Bills', amount: 24000, type: 'expense', date: '2026-12-03', reference: 'UPI-774120', source: 'user_data' },
  { id: 'tx-103', title: 'Organic Groceries & Fresh Produce', category: 'Food & Dining', amount: 4250, type: 'expense', date: '2026-12-05', reference: 'UPI-881204', source: 'user_data' },
  { id: 'tx-104', title: 'Metro & Cab Commute Pass', category: 'Travel & Transit', amount: 1850, type: 'expense', date: '2026-12-06', reference: 'CARD-4410', source: 'user_data' },
  { id: 'tx-105', title: 'Artisan Coffee & Bistro Lunch', category: 'Food & Dining', amount: 1320, type: 'expense', date: '2026-12-07', reference: 'UPI-910293', source: 'user_data' },
];

const INITIAL_BILLS: Bill[] = [
  { id: 'bill-elec', biller: 'APEPDCL Electricity Board', category: 'Electricity', amount: 2840, dueDate: '2026-12-12', status: 'unpaid', accountNumber: 'EL-8849201' },
  { id: 'bill-fiber', biller: 'ACT Fibernet Gigabit Broadband', category: 'Internet', amount: 1199, dueDate: '2026-12-14', status: 'unpaid', accountNumber: 'ACT-551029' },
  { id: 'bill-card', biller: 'HDFC Regalia Credit Statement', category: 'Credit Card', amount: 12450, dueDate: '2026-12-18', status: 'unpaid', accountNumber: 'XXXX-4821' },
  { id: 'bill-water', biller: 'GVMC Municipal Water Supply', category: 'Water', amount: 650, dueDate: '2026-12-02', status: 'paid', accountNumber: 'WM-22019', paidAt: '2026-12-02', transactionRef: 'SIM-PAY-847291' },
];

const INITIAL_EVENTS: CalendarEvent[] = [
  { id: 'ev-1', title: 'Product Architecture Sync', date: TODAY_STR, startTime: '10:30', durationMinutes: 60, category: 'Work', location: 'Google Meet', notes: 'Review Q1 milestones' },
  { id: 'ev-2', title: 'Evening Strength & Cardio', date: TODAY_STR, startTime: '17:30', durationMinutes: 60, category: 'Personal', location: 'Gold’s Gym, MVP Colony' },
  { id: 'ev-3', title: 'Client Design Walkthrough', date: TOMORROW_STR, startTime: '11:00', durationMinutes: 90, category: 'Work', location: 'Innovation Hub' },
  { id: 'ev-4', title: 'Weekend Coastal Drive', date: '2026-12-12', startTime: '08:00', durationMinutes: 180, category: 'Travel', location: 'Rushikonda Beach Road' },
];

const DEMO_RESTAURANTS: Restaurant[] = [
  {
    id: 'rest-1',
    name: 'Dakshin Spice & Courtyard',
    cuisine: 'South Indian & Coastal',
    dietary: 'Veg & Non-Veg',
    rating: 4.8,
    avgCostForTwo: 1400,
    area: 'Siripuram',
    etaMinutes: 15,
    popularDishes: [
      { name: 'Gongura Paneer Tikka', price: 340, isVeg: true },
      { name: 'Coastal Prawn Roast', price: 520, isVeg: false },
      { name: 'Malabar Parotta & Veg Kurma', price: 280, isVeg: true },
    ],
    availableSlots: ['18:30', '19:00', '19:30', '20:30'],
  },
  {
    id: 'rest-2',
    name: 'Sattvik Greens Pure Veg Kitchen',
    cuisine: 'North Indian & Jain',
    dietary: 'Pure Veg',
    rating: 4.7,
    avgCostForTwo: 1100,
    area: 'MVP Colony',
    etaMinutes: 12,
    popularDishes: [
      { name: 'Subz Diwani Handi', price: 320, isVeg: true },
      { name: 'Paneer Lababdar', price: 360, isVeg: true },
      { name: 'Kesar Pistachio Phirni', price: 180, isVeg: true },
    ],
    availableSlots: ['18:00', '19:00', '20:00', '21:00'],
  },
  {
    id: 'rest-3',
    name: 'Verde Botanica Vegan Bistro',
    cuisine: 'Continental & Mediterranean',
    dietary: 'Vegan Friendly',
    rating: 4.6,
    avgCostForTwo: 1600,
    area: 'Beach Road',
    etaMinutes: 18,
    popularDishes: [
      { name: 'Truffle Mushroom Risotto', price: 480, isVeg: true },
      { name: 'Chargrilled Mezze Platter', price: 420, isVeg: true },
      { name: 'Dark Cacao Avocado Mousse', price: 260, isVeg: true },
    ],
    availableSlots: ['18:30', '19:00', '20:00'],
  },
  {
    id: 'rest-4',
    name: 'Saffron & Tandoor Lounge',
    cuisine: 'Mughlai & Kebabs',
    dietary: 'Veg & Non-Veg',
    rating: 4.5,
    avgCostForTwo: 1800,
    area: 'Waltair Main Road',
    etaMinutes: 14,
    popularDishes: [
      { name: 'Murgh Malai Kebab', price: 460, isVeg: false },
      { name: 'Dal Bukhara', price: 340, isVeg: true },
      { name: 'Tandoori Broccoli', price: 310, isVeg: true },
    ],
    availableSlots: ['19:00', '19:30', '20:30', '21:00'],
  },
];

const DEMO_TRAVEL_OPTIONS: TravelOption[] = [
  { id: 'tr-1', mode: 'Flight', operator: 'IndiGo 6E-412', code: '6E-412', from: 'Visakhapatnam (VTZ)', to: 'Hyderabad (HYD)', departureTime: '08:15', arrivalTime: '09:30', durationMinutes: 75, price: 4650, seatsLeft: 9 },
  { id: 'tr-2', mode: 'Flight', operator: 'Air India AI-952', code: 'AI-952', from: 'Visakhapatnam (VTZ)', to: 'Hyderabad (HYD)', departureTime: '17:40', arrivalTime: '18:55', durationMinutes: 75, price: 5290, seatsLeft: 4 },
  { id: 'tr-3', mode: 'Train', operator: 'Vande Bharat Express', code: '20833', from: 'Visakhapatnam (VSKP)', to: 'Secunderabad (SC)', departureTime: '05:45', arrivalTime: '14:15', durationMinutes: 510, price: 1680, seatsLeft: 24 },
  { id: 'tr-4', mode: 'Express Bus', operator: 'Orange Volvo Multi-Axle', code: 'OB-902', from: 'Visakhapatnam', to: 'Hyderabad', departureTime: '21:00', arrivalTime: '07:30', durationMinutes: 630, price: 1350, seatsLeft: 14 },
  { id: 'tr-5', mode: 'Flight', operator: 'IndiGo 6E-889', code: '6E-889', from: 'Visakhapatnam (VTZ)', to: 'Bengaluru (BLR)', departureTime: '10:20', arrivalTime: '11:55', durationMinutes: 95, price: 5490, seatsLeft: 7 },
  { id: 'tr-6', mode: 'Train', operator: 'Duronto Express', code: '12245', from: 'Visakhapatnam (VSKP)', to: 'Bengaluru (SMVB)', departureTime: '19:15', arrivalTime: '11:45', durationMinutes: 990, price: 2150, seatsLeft: 18 },
];

const DEMO_DOCTORS: Doctor[] = [
  { id: 'doc-1', name: 'Dr. Ananya Rao, MD', specialty: 'General Physician', clinic: 'Apollo Reach Clinic, Siripuram', area: 'Siripuram', experienceYears: 14, fee: 700, rating: 4.9, slots: ['10:00', '11:30', '16:30', '18:00'] },
  { id: 'doc-2', name: 'Dr. Vikramaditya Menon, DM', specialty: 'Cardiologist', clinic: 'Care Heart Institute, Ramnagar', area: 'Ramnagar', experienceYears: 19, fee: 1200, rating: 4.8, slots: ['09:30', '12:00', '17:00'] },
  { id: 'doc-3', name: 'Dr. Meera Krishnan, MDS', specialty: 'Dentist', clinic: 'PearlSmile Dental Studio, MVP', area: 'MVP Colony', experienceYears: 11, fee: 600, rating: 4.7, slots: ['10:30', '15:00', '17:30', '19:00'] },
  { id: 'doc-4', name: 'Dr. Siddharth Verma, MD', specialty: 'Dermatologist', clinic: 'Dermacare Wellness, Beach Rd', area: 'Beach Road', experienceYears: 9, fee: 850, rating: 4.8, slots: ['11:00', '14:30', '16:00'] },
];

// ============================================================================
// 3. SHARED APPLICATION CONTEXT & PERSISTENCE ENGINE
// ============================================================================

interface BumbleBContextType {
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;
  // Financial & Payments
  startingBalance: number;
  transactions: Transaction[];
  bills: Bill[];
  availableBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  pendingBillsTotal: number;
  addTransaction: (tx: Omit<Transaction, 'id' | 'source'>) => Transaction;
  executeBillPayment: (billId: string) => { success: boolean; message: string; ref?: string };
  // Calendar
  events: CalendarEvent[];
  checkCalendarConflict: (date: string, startTime: string, durationMinutes: number, excludeId?: string) => CalendarEvent | null;
  addCalendarEvent: (ev: Omit<CalendarEvent, 'id'>) => { success: boolean; event?: CalendarEvent; conflict?: CalendarEvent; message: string };
  updateCalendarEvent: (id: string, updates: Partial<CalendarEvent>) => void;
  deleteCalendarEvent: (id: string) => void;
  // Restaurants
  restaurants: Restaurant[];
  restaurantBookings: RestaurantBooking[];
  createRestaurantBooking: (restaurantId: string, date: string, time: string, partySize: number, syncCalendar?: boolean) => { success: boolean; booking?: RestaurantBooking; message: string };
  // Travel
  travelOptions: TravelOption[];
  travelBookings: TravelBooking[];
  createTravelBooking: (optionId: string, date: string) => { success: boolean; booking?: TravelBooking; message: string };
  // Health
  doctors: Doctor[];
  healthAppointments: HealthAppointment[];
  createHealthAppointment: (doctorId: string, date: string, slot: string, reason: string) => { success: boolean; appointment?: HealthAppointment; message: string };
  // Notifications
  notifications: AppNotification[];
  markAllNotificationsRead: () => void;
  // AI Mode & Key (Session-only memory for key!)
  geminiApiKey: string;
  setGeminiApiKey: (key: string) => void;
  aiStatusMessage: string | null;
  setAiStatusMessage: (msg: string | null) => void;
  // Aggregator Compare List
  compareItems: { type: 'restaurant' | 'travel' | 'doctor'; item: any }[];
  toggleCompareItem: (type: 'restaurant' | 'travel' | 'doctor', item: any) => void;
  clearCompareItems: () => void;
  // Reset
  resetDemoData: () => void;
}

const BumbleBContext = createContext<BumbleBContextType | null>(null);

const useBumbleB = () => {
  const ctx = useContext(BumbleBContext);
  if (!ctx) throw new Error('useBumbleB must be used inside BumbleBProvider');
  return ctx;
};

// Utility to parse HH:MM into minutes since midnight
function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ============================================================================
// 4. INTELLIGENT TOOL ENGINE & DUAL-MODE CONCIERGE ORCHESTRATOR
// ============================================================================

const GEMINI_TOOL_DECLARATIONS = [
  {
    name: 'getFinancialSummary',
    description: 'Retrieve user available balance, monthly income, monthly expenses, surplus, and recent transactions from BumbleB shared data.',
    parameters: { type: 'OBJECT', properties: {} },
  },
  {
    name: 'checkAffordability',
    description: 'Evaluate whether the user can afford a purchase of a given amount based on live balance, upcoming bills, and safety buffer.',
    parameters: {
      type: 'OBJECT',
      properties: {
        itemName: { type: 'STRING', description: 'Name of the item or goal' },
        amount: { type: 'NUMBER', description: 'Cost in INR' },
      },
      required: ['itemName', 'amount'],
    },
  },
  {
    name: 'getUpcomingBills',
    description: 'Fetch all unpaid and paid utility/credit bills from BumbleB Payments.',
    parameters: { type: 'OBJECT', properties: {} },
  },
  {
    name: 'requestBillPayment',
    description: 'Prepare a bill payment confirmation card for the user. Never executes without confirmation.',
    parameters: {
      type: 'OBJECT',
      properties: {
        billQuery: { type: 'STRING', description: 'Biller name or category like electricity, internet, credit card' },
      },
      required: ['billQuery'],
    },
  },
  {
    name: 'getCalendarEvents',
    description: 'Retrieve scheduled calendar events, optionally filtered by YYYY-MM-DD date.',
    parameters: {
      type: 'OBJECT',
      properties: {
        dateFilter: { type: 'STRING', description: 'Optional date YYYY-MM-DD' },
      },
    },
  },
  {
    name: 'requestCreateCalendarEvent',
    description: 'Check conflicts and prepare a confirmation card to schedule a new event on the user calendar.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        date: { type: 'STRING', description: 'YYYY-MM-DD format. Today is 2026-12-08, tomorrow is 2026-12-09.' },
        startTime: { type: 'STRING', description: '24-hour HH:MM format, e.g., 16:00' },
        durationMinutes: { type: 'NUMBER' },
        category: { type: 'STRING', description: 'Work, Personal, Dining, Travel, Health, or Study' },
      },
      required: ['title', 'date', 'startTime', 'durationMinutes'],
    },
  },
  {
    name: 'searchRestaurants',
    description: 'Search restaurants in the aggregator by cuisine, dietary preference, or max budget.',
    parameters: {
      type: 'OBJECT',
      properties: {
        dietary: { type: 'STRING', description: 'Pure Veg, Vegan Friendly, or Veg & Non-Veg' },
        cuisine: { type: 'STRING' },
      },
    },
  },
  {
    name: 'getRouteAndTraffic',
    description: 'Check simulated traffic conditions, routes, and mobility fares between origin and destination.',
    parameters: {
      type: 'OBJECT',
      properties: {
        origin: { type: 'STRING' },
        destination: { type: 'STRING' },
      },
      required: ['origin', 'destination'],
    },
  },
  {
    name: 'planEveningWorkflow',
    description: 'Orchestrate a multi-step evening dinner plan with friends ensuring the user returns home before a curfew time.',
    parameters: {
      type: 'OBJECT',
      properties: {
        curfewTime: { type: 'STRING', description: '24-hour HH:MM time to be home by, e.g., 21:00' },
        partySize: { type: 'NUMBER' },
        dietaryPreference: { type: 'STRING' },
      },
      required: ['curfewTime'],
    },
  },
  {
    name: 'scheduleCustomActivity',
    description: 'Book or schedule any custom activity, gym session, haircut, sports court, class, or personal appointment onto the user calendar after conflict checking.',
    parameters: {
      type: 'OBJECT',
      properties: {
        activityName: { type: 'STRING', description: 'Title of the booking/session, e.g., Gym Workout Session, Haircut Appointment' },
        date: { type: 'STRING', description: 'YYYY-MM-DD format. Today is 2026-12-08, tomorrow is 2026-12-09.' },
        startTime: { type: 'STRING', description: '24-hour HH:MM format, e.g., 07:00 or 18:00' },
        durationMinutes: { type: 'NUMBER' },
        location: { type: 'STRING' },
        category: { type: 'STRING', description: 'Work, Personal, Dining, Travel, Health, or Study' },
      },
      required: ['activityName'],
    },
  },
  {
    name: 'searchDoctors',
    description: 'Search doctors and wellness clinics by specialty.',
    parameters: {
      type: 'OBJECT',
      properties: {
        specialty: { type: 'STRING' },
      },
    },
  },
  {
    name: 'searchTravel',
    description: 'Search flights, trains, and express buses by destination.',
    parameters: {
      type: 'OBJECT',
      properties: {
        destination: { type: 'STRING' },
      },
    },
  },
];

// ============================================================================
// 5. MAIN APPLICATION PROVIDER
// ============================================================================

const STORAGE_KEY = 'bumbleb_state_v1';

const BumbleBProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const loadInitial = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to read localStorage:', e);
    }
    return null;
  };

  const cached = useMemo(() => loadInitial(), []);

  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [startingBalance] = useState<number>(48500);
  const [transactions, setTransactions] = useState<Transaction[]>(cached?.transactions || INITIAL_TRANSACTIONS);
  const [bills, setBills] = useState<Bill[]>(cached?.bills || INITIAL_BILLS);
  const [events, setEvents] = useState<CalendarEvent[]>(cached?.events || INITIAL_EVENTS);
  const [restaurantBookings, setRestaurantBookings] = useState<RestaurantBooking[]>(cached?.restaurantBookings || []);
  const [travelBookings, setTravelBookings] = useState<TravelBooking[]>(cached?.travelBookings || []);
  const [healthAppointments, setHealthAppointments] = useState<HealthAppointment[]>(cached?.healthAppointments || []);
  const [notifications, setNotifications] = useState<AppNotification[]>(
    cached?.notifications || [
      {
        id: 'notif-1',
        title: 'Electricity Bill Due Soon',
        message: 'APEPDCL Electricity bill of ₹2,840 is due on Dec 12, 2026.',
        timestamp: '2026-12-08 09:00',
        type: 'warning',
        read: false,
      },
      {
        id: 'notif-2',
        title: 'BumbleB Shared Layer Ready',
        message: 'All 8 service modules and Concierge tools are synced to persistent storage.',
        timestamp: '2026-12-08 08:30',
        type: 'info',
        read: false,
      },
    ]
  );

  // Session-only API key (never persisted to localStorage per security requirement)
  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  const [aiStatusMessage, setAiStatusMessage] = useState<string | null>(null);
  const [compareItems, setCompareItems] = useState<{ type: 'restaurant' | 'travel' | 'doctor'; item: any }[]>([]);

  // Persist shared state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          transactions,
          bills,
          events,
          restaurantBookings,
          travelBookings,
          healthAppointments,
          notifications,
        })
      );
    } catch (e) {
      console.error('Persistence error:', e);
    }
  }, [transactions, bills, events, restaurantBookings, travelBookings, healthAppointments, notifications]);

  const pushNotification = (title: string, message: string, type: 'info' | 'success' | 'warning' = 'info') => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        message,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type,
        read: false,
      },
      ...prev,
    ]);
  };

  // Derived financial metrics from single source of truth
  const monthlyIncome = useMemo(
    () => transactions.filter((t) => t.type === 'income').reduce((acc, t) => acc + t.amount, 0),
    [transactions]
  );
  const monthlyExpenses = useMemo(
    () => transactions.filter((t) => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0),
    [transactions]
  );
  const availableBalance = useMemo(
    () => startingBalance + monthlyIncome - monthlyExpenses,
    [startingBalance, monthlyIncome, monthlyExpenses]
  );
  const pendingBillsTotal = useMemo(
    () => bills.filter((b) => b.status === 'unpaid').reduce((acc, b) => acc + b.amount, 0),
    [bills]
  );

  const addTransaction = (tx: Omit<Transaction, 'id' | 'source'>): Transaction => {
    const newTx: Transaction = {
      ...tx,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      source: 'user_data',
    };
    setTransactions((prev) => [newTx, ...prev]);
    return newTx;
  };

  const executeBillPayment = (billId: string): { success: boolean; message: string; ref?: string } => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return { success: false, message: 'Bill record not found.' };
    if (target.status === 'paid') {
      return { success: true, message: `Bill already paid (Ref: ${target.transactionRef}).`, ref: target.transactionRef };
    }
    if (availableBalance < target.amount) {
      return { success: false, message: `Insufficient balance (₹${availableBalance.toLocaleString()}) to pay ₹${target.amount.toLocaleString()}.` };
    }

    const ref = `SIM-PAY-${Math.floor(100000 + Math.random() * 900000)}`;
    setBills((prev) =>
      prev.map((b) =>
        b.id === billId ? { ...b, status: 'paid', paidAt: TODAY_STR, transactionRef: ref } : b
      )
    );
    addTransaction({
      title: `${target.biller} (Simulated Bill Pay)`,
      category: 'Utilities & Bills',
      amount: target.amount,
      type: 'expense',
      date: TODAY_STR,
      reference: ref,
    });
    pushNotification(
      'Simulated Bill Payment Completed',
      `Paid ₹${target.amount.toLocaleString()} to ${target.biller}. Ref: ${ref}`,
      'success'
    );
    return { success: true, message: `Simulated payment of ₹${target.amount.toLocaleString()} verified.`, ref };
  };

  const checkCalendarConflict = (
    date: string,
    startTime: string,
    durationMinutes: number,
    excludeId?: string
  ): CalendarEvent | null => {
    const newStart = timeToMinutes(startTime);
    const newEnd = newStart + durationMinutes;
    for (const ev of events) {
      if (excludeId && ev.id === excludeId) continue;
      if (ev.date !== date) continue;
      const evStart = timeToMinutes(ev.startTime);
      const evEnd = evStart + ev.durationMinutes;
      if (newStart < evEnd && newEnd > evStart) {
        return ev;
      }
    }
    return null;
  };

  const addCalendarEvent = (
    ev: Omit<CalendarEvent, 'id'>
  ): { success: boolean; event?: CalendarEvent; conflict?: CalendarEvent; message: string } => {
    // Idempotency check
    const duplicate = events.find(
      (e) => e.title.toLowerCase() === ev.title.toLowerCase() && e.date === ev.date && e.startTime === ev.startTime
    );
    if (duplicate) {
      return { success: true, event: duplicate, message: 'Event already exists on your calendar.' };
    }

    const conflict = checkCalendarConflict(ev.date, ev.startTime, ev.durationMinutes);
    const created: CalendarEvent = {
      ...ev,
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setEvents((prev) => [...prev, created]);
    pushNotification(
      'Calendar Updated',
      `"${created.title}" added on ${created.date} at ${created.startTime}.`,
      conflict ? 'warning' : 'success'
    );
    return {
      success: true,
      event: created,
      conflict: conflict || undefined,
      message: conflict
        ? `Added "${created.title}", but note an overlap with "${conflict.title}".`
        : `Scheduled "${created.title}" on ${created.date} at ${created.startTime}.`,
    };
  };

  const updateCalendarEvent = (id: string, updates: Partial<CalendarEvent>) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
  };

  const deleteCalendarEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    pushNotification('Event Removed', 'Calendar event has been deleted.', 'info');
  };

  const createRestaurantBooking = (
    restaurantId: string,
    date: string,
    time: string,
    partySize: number,
    syncCalendar = true
  ): { success: boolean; booking?: RestaurantBooking; message: string } => {
    const restaurant = DEMO_RESTAURANTS.find((r) => r.id === restaurantId);
    if (!restaurant) return { success: false, message: 'Restaurant not found.' };

    // Idempotency guard
    const existing = restaurantBookings.find(
      (b) => b.restaurantId === restaurantId && b.date === date && b.time === time && b.partySize === partySize
    );
    if (existing) {
      return { success: true, booking: existing, message: `Demo reservation already confirmed (${existing.confirmationCode}).` };
    }

    const booking: RestaurantBooking = {
      id: `rb-${Date.now()}`,
      restaurantId,
      restaurantName: restaurant.name,
      date,
      time,
      partySize,
      status: 'Demo Confirmed',
      confirmationCode: `BMB-DINE-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: TODAY_STR,
    };

    setRestaurantBookings((prev) => [booking, ...prev]);
    if (syncCalendar) {
      addCalendarEvent({
        title: `Dinner at ${restaurant.name} (${partySize} guests)`,
        date,
        startTime: time,
        durationMinutes: 90,
        category: 'Dining',
        location: restaurant.area,
        notes: `Demo Reservation Ref: ${booking.confirmationCode}`,
        linkedModule: 'Restaurants',
      });
    }
    pushNotification(
      'Demo Table Reserved',
      `${restaurant.name} for ${partySize} on ${date} at ${time} (${booking.confirmationCode}).`,
      'success'
    );
    return { success: true, booking, message: `Demo reservation confirmed at ${restaurant.name}.` };
  };

  const createTravelBooking = (
    optionId: string,
    date: string
  ): { success: boolean; booking?: TravelBooking; message: string } => {
    const opt = DEMO_TRAVEL_OPTIONS.find((o) => o.id === optionId);
    if (!opt) return { success: false, message: 'Travel option not found.' };

    const booking: TravelBooking = {
      id: `tb-${Date.now()}`,
      optionId,
      operator: opt.operator,
      mode: opt.mode,
      from: opt.from,
      to: opt.to,
      date,
      departureTime: opt.departureTime,
      price: opt.price,
      pnr: `SIM-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      status: 'Demo Ticket Issued',
    };
    setTravelBookings((prev) => [booking, ...prev]);
    addTransaction({
      title: `${opt.mode}: ${opt.from} → ${opt.to} (Demo)`,
      category: 'Travel & Transit',
      amount: opt.price,
      type: 'expense',
      date: TODAY_STR,
      reference: booking.pnr,
    });
    addCalendarEvent({
      title: `${opt.mode} to ${opt.to} (${opt.operator})`,
      date,
      startTime: opt.departureTime,
      durationMinutes: opt.durationMinutes,
      category: 'Travel',
      location: opt.from,
      notes: `Simulated PNR: ${booking.pnr}`,
      linkedModule: 'Travel',
    });
    pushNotification('Demo Travel Booked', `${opt.operator} to ${opt.to} on ${date}. PNR: ${booking.pnr}`, 'success');
    return { success: true, booking, message: `Demo ticket issued (${booking.pnr}).` };
  };

  const createHealthAppointment = (
    doctorId: string,
    date: string,
    slot: string,
    reason: string
  ): { success: boolean; appointment?: HealthAppointment; message: string } => {
    const doc = DEMO_DOCTORS.find((d) => d.id === doctorId);
    if (!doc) return { success: false, message: 'Doctor not found.' };

    const appt: HealthAppointment = {
      id: `ha-${Date.now()}`,
      doctorId,
      doctorName: doc.name,
      specialty: doc.specialty,
      clinic: doc.clinic,
      date,
      slot,
      reason: reason || 'General Consultation',
      status: 'Demo Appointment Scheduled',
    };
    setHealthAppointments((prev) => [appt, ...prev]);
    addCalendarEvent({
      title: `Doctor Visit: ${doc.name} (${doc.specialty})`,
      date,
      startTime: slot,
      durationMinutes: 45,
      category: 'Health',
      location: doc.clinic,
      notes: `Demo Health Request: ${appt.reason}`,
      linkedModule: 'Health',
    });
    pushNotification('Demo Appointment Requested', `${doc.name} on ${date} at ${slot}.`, 'success');
    return { success: true, appointment: appt, message: `Demo appointment scheduled with ${doc.name}.` };
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const toggleCompareItem = (type: 'restaurant' | 'travel' | 'doctor', item: any) => {
    setCompareItems((prev) => {
      const exists = prev.some((c) => c.type === type && c.item.id === item.id);
      if (exists) return prev.filter((c) => !(c.type === type && c.item.id === item.id));
      if (prev.length >= 3) return [...prev.slice(1), { type, item }];
      return [...prev, { type, item }];
    });
  };

  const clearCompareItems = () => setCompareItems([]);

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setTransactions(INITIAL_TRANSACTIONS);
    setBills(INITIAL_BILLS);
    setEvents(INITIAL_EVENTS);
    setRestaurantBookings([]);
    setTravelBookings([]);
    setHealthAppointments([]);
    setNotifications([
      {
        id: `notif-reset-${Date.now()}`,
        title: 'Demo Data Reset',
        message: 'All BumbleB records have been restored to initial December 2026 demo state.',
        timestamp: 'Just now',
        type: 'info',
        read: false,
      },
    ]);
  };

  return (
    <BumbleBContext.Provider
      value={{
        activeRoute,
        setActiveRoute,
        startingBalance,
        transactions,
        bills,
        availableBalance,
        monthlyIncome,
        monthlyExpenses,
        pendingBillsTotal,
        addTransaction,
        executeBillPayment,
        events,
        checkCalendarConflict,
        addCalendarEvent,
        updateCalendarEvent,
        deleteCalendarEvent,
        restaurants: DEMO_RESTAURANTS,
        restaurantBookings,
        createRestaurantBooking,
        travelOptions: DEMO_TRAVEL_OPTIONS,
        travelBookings,
        createTravelBooking,
        doctors: DEMO_DOCTORS,
        healthAppointments,
        createHealthAppointment,
        notifications,
        markAllNotificationsRead,
        geminiApiKey,
        setGeminiApiKey,
        aiStatusMessage,
        setAiStatusMessage,
        compareItems,
        toggleCompareItem,
        clearCompareItems,
        resetDemoData,
      }}
    >
      {children}
    </BumbleBContext.Provider>
  );
};

// ============================================================================
// 6. TRUST & HONESTY BADGE COMPONENT
// ============================================================================

const TrustBadge: React.FC<{
  type: 'user_data' | 'simulated' | 'ai_live' | 'demo_ai';
  label?: string;
}> = ({ type, label }) => {
  const styles = {
    user_data: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    simulated: 'bg-amber-50 text-amber-800 border-amber-200',
    ai_live: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    demo_ai: 'bg-slate-100 text-slate-700 border-slate-300',
  };
  const defaultLabels = {
    user_data: 'User Data in BumbleB',
    simulated: 'Simulated Demo Data',
    ai_live: 'Gemini AI Mode Active',
    demo_ai: 'Smart Demo Concierge',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[type]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${
        type === 'user_data' ? 'bg-emerald-500' :
        type === 'simulated' ? 'bg-amber-500' :
        type === 'ai_live' ? 'bg-indigo-500' : 'bg-slate-500'
      }`} />
      {label || defaultLabels[type]}
    </span>
  );
};

// ============================================================================
// 7. CONCIERGE AI ENGINE & WORKSPACE (DUAL-MODE + TOOL ORCHESTRATOR)
// ============================================================================

const ConciergeWorkspace: React.FC<{ initialPrompt?: string; onClearInitialPrompt?: () => void }> = ({
  initialPrompt,
  onClearInitialPrompt,
}) => {
  const ctx = useBumbleB();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content:
        "Hello! I'm **BumbleB Concierge**, your central autonomous life assistant.\n\nI can answer general questions, analyze your real BumbleB finances & bills, manage your calendar with conflict checks, compare routes/traffic, book demo restaurants or doctors, and orchestrate multi-step plans.\n\nTry a quick scenario below or ask me anything naturally!",
      timestamp: 'Now',
      modeUsed: ctx.geminiApiKey ? 'Gemini AI Mode' : 'Smart Demo Mode',
    },
  ]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [convContext, setConvContext] = useState<ConversationContextState>({
    lastRestaurants: [],
    selectedRestaurant: null,
    pendingBookingDraft: {},
    pendingCustomActivity: null,
  });
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      handleSendMessage(initialPrompt);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt]);

  // Execute tool handler against shared application state
  const executeToolCall = (name: string, args: Record<string, any>): { output: any; summary: string; confirmation?: PendingConfirmation } => {
    switch (name) {
      case 'getFinancialSummary': {
        const surplus = ctx.monthlyIncome - ctx.monthlyExpenses;
        return {
          output: {
            availableBalance: ctx.availableBalance,
            monthlyIncome: ctx.monthlyIncome,
            monthlyExpenses: ctx.monthlyExpenses,
            monthlySurplus: surplus,
            pendingBillsTotal: ctx.pendingBillsTotal,
          },
          summary: `Balance: ₹${ctx.availableBalance.toLocaleString()} | Monthly Surplus: ₹${surplus.toLocaleString()} | Unpaid Bills: ₹${ctx.pendingBillsTotal.toLocaleString()}`,
        };
      }
      case 'checkAffordability': {
        const amount = Number(args.amount) || 0;
        const itemName = args.itemName || 'Purchase';
        const afterBills = ctx.availableBalance - ctx.pendingBillsTotal;
        const safetyBuffer = 25000;
        const freeCashAfterBuffer = afterBills - safetyBuffer;
        const canAfford = freeCashAfterBuffer >= amount;
        return {
          output: {
            itemName,
            amount,
            availableBalance: ctx.availableBalance,
            pendingBillsTotal: ctx.pendingBillsTotal,
            afterBills,
            safetyBuffer,
            freeCashAfterBuffer,
            canAfford,
          },
          summary: `${canAfford ? 'Affordable' : 'Tight Budget'}: ₹${freeCashAfterBuffer.toLocaleString()} safe discretionary cash vs ₹${amount.toLocaleString()} cost.`,
        };
      }
      case 'getUpcomingBills': {
        const unpaid = ctx.bills.filter((b) => b.status === 'unpaid');
        return {
          output: unpaid,
          summary: `Found ${unpaid.length} unpaid bill(s) totaling ₹${ctx.pendingBillsTotal.toLocaleString()}.`,
        };
      }
      case 'requestBillPayment': {
        const q = (args.billQuery || '').toLowerCase();
        const match = ctx.bills.find(
          (b) =>
            b.status === 'unpaid' &&
            (b.biller.toLowerCase().includes(q) || b.category.toLowerCase().includes(q))
        ) || ctx.bills.find((b) => b.status === 'unpaid');

        if (!match) {
          return {
            output: { found: false },
            summary: 'No matching unpaid bill found.',
          };
        }
        return {
          output: match,
          summary: `Located unpaid ${match.category} bill (${match.biller}) for ₹${match.amount.toLocaleString()}.`,
          confirmation: {
            id: `conf-${Date.now()}`,
            actionType: 'PAY_BILL',
            title: `Confirm Simulated Bill Payment`,
            description: `Authorize a simulated payment from your BumbleB demo balance. No real money is transferred.`,
            details: [
              { label: 'Biller', value: match.biller },
              { label: 'Account', value: match.accountNumber },
              { label: 'Amount', value: `₹${match.amount.toLocaleString()}` },
              { label: 'Due Date', value: match.dueDate },
            ],
            payload: { billId: match.id },
            status: 'pending',
          },
        };
      }
      case 'getCalendarEvents': {
        const list = args.dateFilter
          ? ctx.events.filter((e) => e.date === args.dateFilter)
          : ctx.events;
        return {
          output: list,
          summary: `Retrieved ${list.length} calendar event(s)${args.dateFilter ? ` for ${args.dateFilter}` : ''}.`,
        };
      }
      case 'requestCreateCalendarEvent': {
        const date = args.date || TOMORROW_STR;
        const startTime = args.startTime || '16:00';
        const durationMinutes = Number(args.durationMinutes) || 60;
        const title = args.title || 'Scheduled Session';
        const category = args.category || 'Personal';
        const conflict = ctx.checkCalendarConflict(date, startTime, durationMinutes);

        return {
          output: { conflict: conflict ? conflict.title : null },
          summary: conflict
            ? `Conflict detected with "${conflict.title}" (${conflict.startTime}). Confirmation requested.`
            : `No schedule conflicts on ${date} at ${startTime}. Ready for confirmation.`,
          confirmation: {
            id: `conf-${Date.now()}`,
            actionType: 'CREATE_EVENT',
            title: conflict ? 'Confirm Event (Time Overlap Detected)' : 'Confirm New Calendar Event',
            description: conflict
              ? `Note: This overlaps with "${conflict.title}" at ${conflict.startTime}. Confirm to add anyway.`
              : 'Add this event to your persistent BumbleB Calendar.',
            details: [
              { label: 'Event', value: title },
              { label: 'Date', value: date },
              { label: 'Time & Duration', value: `${startTime} (${durationMinutes} mins)` },
              { label: 'Category', value: category },
            ],
            payload: { title, date, startTime, durationMinutes, category },
            status: 'pending',
          },
        };
      }
      case 'searchRestaurants': {
        let filtered = [...ctx.restaurants];
        if (args.dietary) {
          const d = args.dietary.toLowerCase();
          if (d.includes('veg') && !d.includes('non')) {
            filtered = filtered.filter((r) => r.dietary === 'Pure Veg' || r.dietary === 'Vegan Friendly');
          }
        }
        if (args.cuisine) {
          const c = args.cuisine.toLowerCase();
          const byCuisine = filtered.filter((r) => r.cuisine.toLowerCase().includes(c));
          if (byCuisine.length > 0) filtered = byCuisine;
        }
        setConvContext((prev) => ({ ...prev, lastRestaurants: filtered }));
        return {
          output: filtered,
          summary: `Found ${filtered.length} matching restaurant(s) in demo aggregator.`,
        };
      }
      case 'getRouteAndTraffic': {
        const origin = args.origin || 'Current Location (MVP Colony)';
        const destination = args.destination || 'Visakhapatnam Airport (VTZ)';
        const routes = [
          { name: 'NH-16 Coastal Highway', etaMins: 32, distanceKm: 18.4, traffic: 'Moderate (+6 min delay)', recommended: true },
          { name: 'NAD Junction City Bypass', etaMins: 41, distanceKm: 16.9, traffic: 'Heavy Congestion (+14 min delay)', recommended: false },
        ];
        const mobility = [
          { mode: 'BumbleB Cab (Sedan)', etaMins: 32, estFare: 340 },
          { mode: 'Auto Rickshaw', etaMins: 38, estFare: 220 },
          { mode: 'Airport Express Shuttle', etaMins: 45, estFare: 120 },
        ];
        return {
          output: { origin, destination, routes, mobility, isSimulated: true },
          summary: `Simulated routes from ${origin} to ${destination}: Fastest is NH-16 (32 mins, Moderate traffic).`,
        };
      }
      case 'planEveningWorkflow': {
        const curfew = args.curfewTime || '21:00';
        const partySize = Number(args.partySize) || 4;
        const curfewMins = timeToMinutes(curfew);
        // Step 1: Check today's calendar
        const todayEvents = ctx.events.filter((e) => e.date === TODAY_STR);
        const lastEventEnd = todayEvents.reduce(
          (max, e) => Math.max(max, timeToMinutes(e.startTime) + e.durationMinutes),
          17 * 60
        );
        // Step 2: Travel & dining math
        const travelEachWay = 20;
        const diningDuration = 75;
        const latestLeaveRestaurant = curfewMins - travelEachWay;
        const recommendedDinnerStart = Math.min(
          Math.max(lastEventEnd + 30, 19 * 60),
          latestLeaveRestaurant - diningDuration
        );
        const startStr = minutesToTime(recommendedDinnerStart);
        const leaveStr = minutesToTime(recommendedDinnerStart + diningDuration);

        const chosenRest =
          ctx.restaurants.find((r) =>
            args.dietaryPreference
              ? r.dietary.toLowerCase().includes(args.dietaryPreference.toLowerCase())
              : r.id === 'rest-1'
          ) || ctx.restaurants[0];

        return {
          output: {
            todayEvents,
            recommendedDinnerStart: startStr,
            leaveRestaurantBy: leaveStr,
            curfew,
            travelEachWay,
            restaurant: chosenRest,
            partySize,
          },
          summary: `Evening plan computed: Dinner at ${chosenRest.name} at ${startStr} (75m) + ${travelEachWay}m return transit ensures home arrival by ${curfew}.`,
          confirmation: {
            id: `conf-${Date.now()}`,
            actionType: 'EXECUTE_EVENING_PLAN',
            title: `Confirm Coordinated Evening Dinner Plan`,
            description: `Books a demo table for ${partySize} and adds the schedule + return buffer to your Calendar.`,
            details: [
              { label: 'Restaurant', value: `${chosenRest.name} (${chosenRest.area})` },
              { label: 'Dinner Slot', value: `${TODAY_STR} at ${startStr} (${partySize} guests)` },
              { label: 'Departure & Curfew', value: `Leave by ${leaveStr} → Home by ${curfew}` },
              { label: 'Est. Bill & Cab', value: `~₹${Math.round((chosenRest.avgCostForTwo / 2) * partySize)} + ₹260 cab (Simulated)` },
            ],
            payload: {
              restaurantId: chosenRest.id,
              date: TODAY_STR,
              time: startStr,
              partySize,
            },
            status: 'pending',
          },
        };
      }
      case 'scheduleCustomActivity': {
        const title = args.activityName || 'Scheduled Activity';
        const date = args.date || TOMORROW_STR;
        const durationMinutes = Number(args.durationMinutes) || 60;
        const category = (args.category as CalendarEvent['category']) || 'Personal';
        const location = args.location || '';

        // Find conflict-free slot if requested slot collides or wasn't explicitly locked
        let chosenTime = args.startTime || '07:00';
        const candidateSlots = [chosenTime, '07:00', '08:00', '17:00', '18:00', '19:00', '10:00'];
        for (const slot of candidateSlots) {
          if (!ctx.checkCalendarConflict(date, slot, durationMinutes)) {
            chosenTime = slot;
            break;
          }
        }
        const conflict = ctx.checkCalendarConflict(date, chosenTime, durationMinutes);

        setConvContext((prev) => ({
          ...prev,
          pendingCustomActivity: {
            title,
            category,
            location,
            date,
            startTime: chosenTime,
            durationMinutes,
          },
        }));

        return {
          output: {
            title,
            date,
            startTime: chosenTime,
            durationMinutes,
            location,
            conflict: conflict ? conflict.title : null,
          },
          summary: conflict
            ? `Slot overlap with "${conflict.title}". Prepared editable confirmation card for ${title}.`
            : `Found conflict-free window on ${date} at ${chosenTime} (${durationMinutes} mins) for "${title}".`,
          confirmation: {
            id: `conf-${Date.now()}`,
            actionType: 'CREATE_EVENT',
            title: `Confirm Booking: ${title}`,
            description:
              'Adjust date, time, or duration below if needed, or confirm directly to add this booking to your Calendar.',
            details: [
              { label: 'Activity', value: title },
              { label: 'Category', value: category },
              ...(location ? [{ label: 'Location', value: location }] : []),
            ],
            editableSchedule: {
              date,
              startTime: chosenTime,
              durationMinutes,
            },
            payload: {
              title,
              date,
              startTime: chosenTime,
              durationMinutes,
              category,
              location,
            },
            status: 'pending',
          },
        };
      }
      case 'searchDoctors': {
        const spec = (args.specialty || '').toLowerCase();
        const docs = spec
          ? ctx.doctors.filter((d) => d.specialty.toLowerCase().includes(spec))
          : ctx.doctors;
        return {
          output: docs,
          summary: `Found ${docs.length} doctor(s) in demo health directory.`,
        };
      }
      case 'searchTravel': {
        const dest = (args.destination || '').toLowerCase();
        const trips = dest
          ? ctx.travelOptions.filter((t) => t.to.toLowerCase().includes(dest))
          : ctx.travelOptions;
        return {
          output: trips,
          summary: `Found ${trips.length} travel option(s) in demo inventory.`,
        };
      }
      default:
        return { output: null, summary: 'No tool executed.' };
    }
  };

  // Update editable date/time/duration inside a pending confirmation card
  const handleUpdateConfirmationSchedule = (
    messageId: string,
    updates: Partial<{ date: string; startTime: string; durationMinutes: number }>
  ) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId || !m.confirmation || !m.confirmation.editableSchedule) return m;
        const updatedSched = { ...m.confirmation.editableSchedule, ...updates };
        return {
          ...m,
          confirmation: {
            ...m.confirmation,
            editableSchedule: updatedSched,
            payload: { ...m.confirmation.payload, ...updatedSched },
          },
        };
      })
    );
  };

  // Handle user clicking "Confirm" on an interactive Confirmation Card
  const handleConfirmAction = (messageId: string, conf: PendingConfirmation) => {
    let verificationText = '';
    if (conf.actionType === 'PAY_BILL') {
      const res = ctx.executeBillPayment(conf.payload.billId);
      verificationText = res.success
        ? `✅ **Verified Payment:** ${res.message} Transaction Reference: \`${res.ref}\`. Your updated balance is **₹${(ctx.availableBalance).toLocaleString()}** and Payment History has been updated.`
        : `❌ **Payment Failed:** ${res.message}`;
    } else if (conf.actionType === 'CREATE_EVENT') {
      const finalPayload = conf.editableSchedule
        ? { ...conf.payload, ...conf.editableSchedule }
        : conf.payload;
      const res = ctx.addCalendarEvent(finalPayload);
      setConvContext((prev) => ({ ...prev, pendingCustomActivity: null }));
      verificationText = res.success
        ? `✅ **Verified Calendar & Booking Update:** ${res.message} It is now visible on your **Calendar** and **Dashboard**.`
        : `❌ **Calendar Error:** ${res.message}`;
    } else if (conf.actionType === 'BOOK_RESTAURANT' || conf.actionType === 'EXECUTE_EVENING_PLAN') {
      const { restaurantId, date, time, partySize } = conf.payload;
      const res = ctx.createRestaurantBooking(restaurantId, date, time, partySize, true);
      verificationText = res.success && res.booking
        ? `✅ **Verified Demo Reservation:** Confirmed table at **${res.booking.restaurantName}** for **${partySize} guests** on **${date} at ${time}** (Code: \`${res.booking.confirmationCode}\`). Also synced to your BumbleB Calendar!`
        : `❌ **Booking Error:** ${res.message}`;
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.confirmation
          ? { ...m, confirmation: { ...m.confirmation, status: 'confirmed' } }
          : m
      )
    );

    setMessages((prev) => [
      ...prev,
      {
        id: `verify-${Date.now()}`,
        role: 'assistant',
        content: verificationText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modeUsed: ctx.geminiApiKey ? 'Gemini AI Mode' : 'Smart Demo Mode',
      },
    ]);
  };

  const handleCancelAction = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.confirmation
          ? { ...m, confirmation: { ...m.confirmation, status: 'cancelled' } }
          : m
      )
    );
    setMessages((prev) => [
      ...prev,
      {
        id: `cancel-${Date.now()}`,
        role: 'assistant',
        content: 'Action cancelled. No changes were made to your records.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  // Gemini API Function Calling integration (when user provides session API key)
  const runGeminiAIMode = async (userText: string): Promise<ChatMessage | null> => {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(ctx.geminiApiKey)}`;
      const systemInstruction = `You are BumbleB Concierge, an autonomous personal life assistant and universal AI assistant. Today is ${TODAY_STR} (Tuesday), tomorrow is ${TOMORROW_STR}. Currency is INR (₹).
- Answer ANY general knowledge, fitness, coding, writing, math, or everyday question thoroughly and helpfully.
- For ANY booking, reservation, class, gym slot, haircut, appointment, or reminder (e.g., "book gym"), call 'scheduleCustomActivity' (or specific restaurant/travel/doctor tools when applicable) so the user gets an interactive confirmation card synced with their Calendar.
- Always use provided tools to inspect user data, check affordability, check calendar conflicts, or prepare confirmations. Never invent completed bookings or payments.`;

      const historyContents = messages.slice(-8).map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }],
      }));

      const contents: any[] = [
        ...historyContents,
        { role: 'user', parts: [{ text: userText }] },
      ];

      const collectedTraces: ToolTraceStep[] = [];
      let pendingConf: PendingConfirmation | undefined;

      for (let turn = 0; turn < 3; turn++) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents,
            tools: [{ functionDeclarations: GEMINI_TOOL_DECLARATIONS }],
          }),
        });

        if (!res.ok) {
          throw new Error(`Gemini API HTTP ${res.status}`);
        }

        const data = await res.json();
        const candidate = data?.candidates?.[0]?.content;
        if (!candidate?.parts) break;

        contents.push(candidate);

        const fnCalls = candidate.parts.filter((p: any) => p.functionCall);
        if (fnCalls.length === 0) {
          const textPart = candidate.parts.map((p: any) => p.text || '').join('\n').trim();
          return {
            id: `ai-${Date.now()}`,
            role: 'assistant',
            content: textPart || 'Completed your request using BumbleB tools.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            modeUsed: 'Gemini AI Mode',
            toolTraces: collectedTraces.length ? collectedTraces : undefined,
            confirmation: pendingConf,
          };
        }

        const fnResponses = fnCalls.map((fc: any) => {
          const { name, args } = fc.functionCall;
          const execRes = executeToolCall(name, args || {});
          if (execRes.confirmation) pendingConf = execRes.confirmation;
          collectedTraces.push({
            toolName: name,
            args: args || {},
            resultSummary: execRes.summary,
            verified: true,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          });
          return {
            functionResponse: {
              name,
              response: { result: execRes.output },
            },
          };
        });

        contents.push({ role: 'user', parts: fnResponses });
      }
      return null;
    } catch (err: any) {
      ctx.setAiStatusMessage(`Gemini AI Mode encountered an error (${err.message}). Seamlessly fell back to Smart Demo Mode.`);
      return null;
    }
  };

  // Universal Natural-Language Understanding & Multi-Tool Orchestrator (Smart Demo Mode)
  const runSmartDemoMode = (userText: string): ChatMessage => {
    const q = userText.trim();
    const lower = q.toLowerCase();
    const traces: ToolTraceStep[] = [];
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Helper: Parse natural date/time/duration from any user utterance
    const extractScheduleParams = (text: string, defaultTime = '07:00', defaultDuration = 60) => {
      const t = text.toLowerCase();
      let date = t.includes('today') || t.includes('tonight') ? TODAY_STR : TOMORROW_STR;
      const isoMatch = t.match(/\b(202\d-\d{2}-\d{2})\b/);
      if (isoMatch) date = isoMatch[1];
      else if (t.includes('day after')) date = DAY_AFTER_STR;
      else if (t.includes('next week')) date = NEXT_WEEK_STR;

      let startTime = defaultTime;
      let explicitTime = false;
      const timeMatch = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
      const time24Match = t.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
      if (timeMatch) {
        let h = parseInt(timeMatch[1], 10);
        const m = timeMatch[2] || '00';
        const mer = timeMatch[3].toLowerCase();
        if (mer === 'pm' && h < 12) h += 12;
        if (mer === 'am' && h === 12) h = 0;
        startTime = `${String(h).padStart(2, '0')}:${m}`;
        explicitTime = true;
      } else if (time24Match) {
        startTime = `${String(parseInt(time24Match[1], 10)).padStart(2, '0')}:${time24Match[2]}`;
        explicitTime = true;
      } else if (t.includes('morning')) {
        startTime = '07:30';
        explicitTime = true;
      } else if (t.includes('afternoon')) {
        startTime = '15:00';
        explicitTime = true;
      } else if (t.includes('evening') || t.includes('tonight')) {
        startTime = '19:00';
        explicitTime = true;
      }

      const durHr = t.match(/(\d+(?:\.\d+)?)\s*(?:hour|hr)/i);
      const durMin = t.match(/(\d+)\s*(?:min|minute)/i);
      const durationMinutes = durHr
        ? Math.round(parseFloat(durHr[1]) * 60)
        : durMin
        ? parseInt(durMin[1], 10)
        : defaultDuration;

      return { date, startTime, durationMinutes, explicitTime };
    };

    // Helper: Safe arithmetic & calculation evaluator
    const tryEvaluateMath = (text: string): string | null => {
      // Percentage: "15% of 8000"
      const pctMatch = text.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*[₹rs.\s]*([\d,]+(?:\.\d+)?)/i);
      if (pctMatch) {
        const pct = parseFloat(pctMatch[1]);
        const base = parseFloat(pctMatch[2].replace(/,/g, ''));
        const val = (pct / 100) * base;
        return `**${pct}% of ${base.toLocaleString()}** = **${val.toLocaleString(undefined, { maximumFractionDigits: 2 })}**`;
      }

      // Bill Split: "split 4500 by 4" or "split 3600 among 3"
      const splitMatch = text.match(/split\s*[₹rs.\s]*([\d,]+(?:\.\d+)?)\s*(?:by|among|between|into)\s*(\d+)/i);
      if (splitMatch) {
        const total = parseFloat(splitMatch[1].replace(/,/g, ''));
        const ways = parseInt(splitMatch[2], 10);
        if (ways > 0) {
          const each = total / ways;
          return `Splitting **₹${total.toLocaleString()}** equally among **${ways} people** comes to **₹${each.toLocaleString(undefined, { maximumFractionDigits: 2 })} per person**.`;
        }
      }

      // EMI Estimate: "emi for 100000" or "emi for 1 lakh"
      if (text.toLowerCase().includes('emi')) {
        const lakhMatch = text.match(/(\d+(?:\.\d+)?)\s*lakh/i);
        const numMatch = text.match(/[₹rs.\s]*([\d,]{4,})/i);
        const principal = lakhMatch
          ? parseFloat(lakhMatch[1]) * 100000
          : numMatch
          ? parseFloat(numMatch[1].replace(/,/g, ''))
          : 0;
        if (principal > 0) {
          const annualRate = 10.5;
          const r = annualRate / 12 / 100;
          const n = 12;
          const emi = (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
          return (
            `### Estimated Loan EMI Breakdown\n` +
            `- **Principal:** ₹${principal.toLocaleString()}\n` +
            `- **Assumed Interest Rate:** ${annualRate}% p.a. over **12 months**\n` +
            `- **Estimated Monthly EMI:** **₹${Math.round(emi).toLocaleString()}/month**\n` +
            `- **Total Payable:** ₹${Math.round(emi * n).toLocaleString()}`
          );
        }
      }

      // Currency conversion (indicative demo rates)
      const fxMatch = text.match(/(?:convert\s*)?(\d+(?:\.\d+)?)\s*(usd|eur|gbp)\s*(?:to|in)\s*inr/i);
      if (fxMatch) {
        const amt = parseFloat(fxMatch[1]);
        const cur = fxMatch[2].toUpperCase();
        const rates: Record<string, number> = { USD: 84.5, EUR: 91.2, GBP: 107.4 };
        const inr = amt * (rates[cur] || 84.5);
        return `**${amt} ${cur}** ≈ **₹${inr.toLocaleString(undefined, { maximumFractionDigits: 2 })} INR** *(indicative reference rate: 1 ${cur} = ₹${rates[cur]})*.`;
      }

      // Pure arithmetic expression: e.g. "(2450 + 1890) * 1.18" or "what is 125 * 16"
      const cleaned = text
        .replace(/^(?:what\s+is|calculate|compute|solve|eval)\s+/i, '')
        .replace(/[₹$,?]/g, '')
        .trim();
      if (/^[\d\s+\-*/().%]+$/.test(cleaned) && /[\d]/.test(cleaned) && /[+\-*/%]/.test(cleaned)) {
        try {
          const fn = new Function(`return (${cleaned});`);
          const res = fn();
          if (typeof res === 'number' && isFinite(res)) {
            return `\`${cleaned}\` = **${res.toLocaleString(undefined, { maximumFractionDigits: 4 })}**`;
          }
        } catch {
          return null;
        }
      }
      return null;
    };

    // 0. Follow-up refinement for a pending custom activity (e.g. user says "tomorrow at 6 pm" after "book gym")
    if (
      convContext.pendingCustomActivity &&
      !lower.includes('restaurant') &&
      (lower.includes('tomorrow') || lower.includes('today') || /\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i.test(lower))
    ) {
      const prevAct = convContext.pendingCustomActivity;
      const parsed = extractScheduleParams(q, prevAct.startTime, prevAct.durationMinutes);
      const res = executeToolCall('scheduleCustomActivity', {
        activityName: prevAct.title,
        date: parsed.date,
        startTime: parsed.startTime,
        durationMinutes: parsed.durationMinutes,
        location: prevAct.location,
        category: prevAct.category,
      });
      traces.push({
        toolName: 'scheduleCustomActivity',
        args: { activityName: prevAct.title, date: parsed.date, startTime: parsed.startTime },
        resultSummary: res.summary,
        verified: true,
        timestamp: nowTime,
      });
      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content: `Updated your **${prevAct.title}** slot to **${parsed.date} at ${parsed.startTime}** (${parsed.durationMinutes} mins). Click **Confirm & Execute** below to save it to your Calendar:`,
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        toolTraces: traces,
        confirmation: res.confirmation,
      };
    }

    // 1. Math, Percentages, Splits, EMI & Conversions
    const mathAnswer = tryEvaluateMath(q);
    if (mathAnswer) {
      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content: mathAnswer,
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        isGeneralKnowledge: true,
      };
    }

    // 2. Multi-Service: Evening Dinner + Curfew Workflow
    if ((lower.includes('dinner') || lower.includes('evening')) && (lower.includes('9 pm') || lower.includes('curfew') || lower.includes('home by') || lower.includes('friends'))) {
      const calRes = executeToolCall('getCalendarEvents', { dateFilter: TODAY_STR });
      traces.push({ toolName: 'getCalendarEvents', args: { dateFilter: TODAY_STR }, resultSummary: calRes.summary, verified: true, timestamp: nowTime });

      const routeRes = executeToolCall('getRouteAndTraffic', { origin: 'MVP Colony', destination: 'Siripuram Dining District' });
      traces.push({ toolName: 'getRouteAndTraffic', args: { origin: 'MVP Colony', destination: 'Siripuram' }, resultSummary: routeRes.summary, verified: true, timestamp: nowTime });

      const planRes = executeToolCall('planEveningWorkflow', { curfewTime: '21:00', partySize: 4 });
      traces.push({ toolName: 'planEveningWorkflow', args: { curfewTime: '21:00', partySize: 4 }, resultSummary: planRes.summary, verified: true, timestamp: nowTime });

      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content:
          `I coordinated your **Calendar**, **Simulated Traffic**, and **Restaurant Aggregator** to build a timeline that gets you home before **9:00 PM**:\n\n` +
          `1. **Calendar Check:** Your evening workout ends at **18:30**, leaving your evening free.\n` +
          `2. **Transit Buffer:** Travel between home and **${planRes.output.restaurant.name}** (${planRes.output.restaurant.area}) takes ~**20 mins** each way.\n` +
          `3. **Recommended Schedule:**\n` +
          `   - **19:00 – 20:15:** Dinner at **${planRes.output.restaurant.name}** (4 guests)\n` +
          `   - **20:20 – 20:40:** Return cab ride (arriving home **20 mins ahead of your 9:00 PM curfew**)\n\n` +
          `Please confirm below if you'd like me to lock in this demo table and add it to your Calendar.`,
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        toolTraces: traces,
        confirmation: planRes.confirmation,
      };
    }

    // 3. Finance + Affordability + Bills
    if (lower.includes('afford') || lower.includes('spend') || lower.includes('balance') || lower.includes('financial') || lower.includes('budget')) {
      const finRes = executeToolCall('getFinancialSummary', {});
      traces.push({ toolName: 'getFinancialSummary', args: {}, resultSummary: finRes.summary, verified: true, timestamp: nowTime });

      const billsRes = executeToolCall('getUpcomingBills', {});
      traces.push({ toolName: 'getUpcomingBills', args: {}, resultSummary: billsRes.summary, verified: true, timestamp: nowTime });

      const amountMatch = lower.match(/[₹rs.\s]*([\d,]{3,})/);
      const itemAmount = amountMatch ? parseInt(amountMatch[1].replace(/,/g, ''), 10) : 0;
      const itemName = lower.includes('laptop') ? 'Laptop' : lower.includes('trip') ? 'Trip' : 'Planned Purchase';

      if (itemAmount > 0 || lower.includes('afford')) {
        const targetAmt = itemAmount > 0 ? itemAmount : 40000;
        const affRes = executeToolCall('checkAffordability', { itemName, amount: targetAmt });
        traces.push({ toolName: 'checkAffordability', args: { itemName, amount: targetAmt }, resultSummary: affRes.summary, verified: true, timestamp: nowTime });

        const { availableBalance, pendingBillsTotal, afterBills, safetyBuffer, freeCashAfterBuffer, canAfford } = affRes.output;
        const billLines = billsRes.output.map((b: Bill) => `• **${b.biller}** (${b.category}): ₹${b.amount.toLocaleString()} due ${b.dueDate}`).join('\n');

        return {
          id: `demo-${Date.now()}`,
          role: 'assistant',
          content:
            `### Affordability Analysis: ${itemName} (₹${targetAmt.toLocaleString()})\n` +
            `- **Current Available Balance:** ₹${availableBalance.toLocaleString()}\n` +
            `- **Less Upcoming Unpaid Bills:** −₹${pendingBillsTotal.toLocaleString()} (Leaves ₹${afterBills.toLocaleString()})\n` +
            `- **Less Recommended Safety Buffer:** −₹${safetyBuffer.toLocaleString()}\n` +
            `- **Safe Discretionary Budget:** **₹${freeCashAfterBuffer.toLocaleString()}**\n\n` +
            `**Verdict:** ${
              canAfford
                ? `✅ **Yes, you can comfortably afford this ₹${targetAmt.toLocaleString()} ${itemName.toLowerCase()}** while covering all upcoming bills and preserving your ₹25,000 safety cushion.`
                : `⚠️ **Tight Fit:** You have ₹${afterBills.toLocaleString()} after bills, so buying a ₹${targetAmt.toLocaleString()} ${itemName.toLowerCase()} would dip into your ₹25,000 emergency buffer by ₹${Math.abs(freeCashAfterBuffer - targetAmt).toLocaleString()}.`
            }\n\n` +
            `**Your Upcoming Unpaid Bills (${billsRes.output.length}):**\n${billLines || 'All bills paid!'}`,
          timestamp: nowTime,
          modeUsed: 'Smart Demo Mode',
          toolTraces: traces,
        };
      }

      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content:
          `### Your Live BumbleB Financial Summary\n` +
          `- **Available Balance:** ₹${ctx.availableBalance.toLocaleString()}\n` +
          `- **December Income:** +₹${ctx.monthlyIncome.toLocaleString()}\n` +
          `- **December Expenses:** −₹${ctx.monthlyExpenses.toLocaleString()}\n` +
          `- **Pending Unpaid Bills:** ₹${ctx.pendingBillsTotal.toLocaleString()} (${billsRes.output.length} bills)\n\n` +
          `Ask *"Can I afford a ₹40,000 laptop?"* or *"Pay my electricity bill"* anytime.`,
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        toolTraces: traces,
      };
    }

    // 4. Bills & Payments
    if (lower.includes('bill') || (lower.includes('pay') && !lower.includes('how to pay'))) {
      const billsRes = executeToolCall('getUpcomingBills', {});
      traces.push({ toolName: 'getUpcomingBills', args: {}, resultSummary: billsRes.summary, verified: true, timestamp: nowTime });

      if (lower.includes('pay')) {
        const payReq = executeToolCall('requestBillPayment', { billQuery: lower });
        traces.push({ toolName: 'requestBillPayment', args: { billQuery: lower }, resultSummary: payReq.summary, verified: true, timestamp: nowTime });

        if (payReq.confirmation) {
          return {
            id: `demo-${Date.now()}`,
            role: 'assistant',
            content: `I found your unpaid **${payReq.output.biller}** bill for **₹${payReq.output.amount.toLocaleString()}** (Due: ${payReq.output.dueDate}).\n\nPlease review and confirm below to execute a **simulated payment**:`,
            timestamp: nowTime,
            modeUsed: 'Smart Demo Mode',
            toolTraces: traces,
            confirmation: payReq.confirmation,
          };
        }
      }

      const listText = billsRes.output
        .map((b: Bill) => `- **${b.biller}** (${b.category}): **₹${b.amount.toLocaleString()}** — Due ${b.dueDate}`)
        .join('\n');

      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content:
          billsRes.output.length > 0
            ? `Here are your upcoming unpaid bills (Total: **₹${ctx.pendingBillsTotal.toLocaleString()}**):\n\n${listText}\n\nSay *"Pay my electricity bill"* or *"Pay internet bill"* if you'd like to run a simulated payment.`
            : '🎉 You have zero unpaid bills right now!',
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        toolTraces: traces,
      };
    }

    // 5. Doctor / Health Discovery & Appointments
    if (lower.includes('doctor') || lower.includes('dentist') || lower.includes('cardiologist') || lower.includes('dermatologist') || lower.includes('clinic') || lower.includes('health checkup')) {
      const docRes = executeToolCall('searchDoctors', {
        specialty: lower.includes('dentist')
          ? 'Dentist'
          : lower.includes('cardio')
          ? 'Cardiologist'
          : lower.includes('derma')
          ? 'Dermatologist'
          : '',
      });
      traces.push({ toolName: 'searchDoctors', args: {}, resultSummary: docRes.summary, verified: true, timestamp: nowTime });

      const firstDoc: Doctor = docRes.output[0] || ctx.doctors[0];
      const parsed = extractScheduleParams(q, firstDoc.slots[0], 45);
      const schedRes = executeToolCall('scheduleCustomActivity', {
        activityName: `Doctor Visit: ${firstDoc.name} (${firstDoc.specialty})`,
        date: parsed.date,
        startTime: parsed.explicitTime ? parsed.startTime : firstDoc.slots[0],
        durationMinutes: 45,
        location: firstDoc.clinic,
        category: 'Health',
      });
      traces.push({ toolName: 'scheduleCustomActivity', args: { doctor: firstDoc.name }, resultSummary: schedRes.summary, verified: true, timestamp: nowTime });

      const docList = docRes.output
        .map((d: Doctor) => `- **${d.name}** (${d.specialty}) • ${d.clinic} • Fee: ₹${d.fee}`)
        .join('\n');

      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content:
          `Here are available doctors in the BumbleB demo directory:\n\n${docList}\n\n` +
          `I have prepared a demo appointment slot with **${firstDoc.name}** below — adjust the date/time if needed and confirm:`,
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        toolTraces: traces,
        confirmation: schedRes.confirmation,
      };
    }

    // 6. Travel / Flight / Train / Bus Search
    if (lower.includes('flight') || lower.includes('train') || lower.includes('bus') || lower.includes('travel to') || lower.includes('book trip')) {
      const dest = lower.includes('bengaluru') || lower.includes('bangalore') ? 'Bengaluru' : lower.includes('hyderabad') ? 'Hyderabad' : '';
      const trRes = executeToolCall('searchTravel', { destination: dest });
      traces.push({ toolName: 'searchTravel', args: { destination: dest || 'All' }, resultSummary: trRes.summary, verified: true, timestamp: nowTime });

      const lines = trRes.output
        .slice(0, 4)
        .map((t: TravelOption) => `- **${t.operator}** (${t.mode}): ${t.from} → ${t.to} at **${t.departureTime}** (${t.durationMinutes}m) — **₹${t.price.toLocaleString()}**`)
        .join('\n');

      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content:
          `### Simulated Travel Options ${dest ? `to ${dest}` : ''}\n${lines}\n\n` +
          `You can book any of these directly in the **Travel** tab (which also syncs your ticket to Calendar and Expense Ledger).`,
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        toolTraces: traces,
      };
    }

    // 7. Contextual Restaurant Discovery & Follow-Up Memory
    if (
      lower.includes('restaurant') ||
      lower.includes('vegetarian') ||
      lower.includes('veg ') ||
      lower.includes('second one') ||
      lower.includes('first one') ||
      (lower.includes('book it') && convContext.selectedRestaurant)
    ) {
      if ((lower.includes('second') || lower.includes('first') || lower.includes('2nd') || lower.includes('1st')) && convContext.lastRestaurants.length > 0) {
        const idx = lower.includes('second') || lower.includes('2nd') ? 1 : 0;
        const picked = convContext.lastRestaurants[idx] || convContext.lastRestaurants[0];
        setConvContext((prev) => ({ ...prev, selectedRestaurant: picked }));
        return {
          id: `demo-${Date.now()}`,
          role: 'assistant',
          content:
            `Got it! You selected **${picked.name}** (${picked.cuisine}, ${picked.dietary} • ₹${picked.avgCostForTwo} for two • ${picked.area}).\n\n` +
            `Would you like to book a table? Just let me know the **date, time, and party size** (for example: *"Book it for two tomorrow at 7 PM"*).`,
          timestamp: nowTime,
          modeUsed: 'Smart Demo Mode',
        };
      }

      if ((lower.includes('book') || lower.includes('reserve')) && convContext.selectedRestaurant) {
        const rest = convContext.selectedRestaurant;
        const date = lower.includes('tomorrow') ? TOMORROW_STR : TODAY_STR;
        const partySize = lower.includes('two') || lower.includes('2') ? 2 : lower.includes('four') || lower.includes('4') ? 4 : 2;
        const time = lower.includes('8') ? '20:00' : '19:00';

        const conf: PendingConfirmation = {
          id: `conf-${Date.now()}`,
          actionType: 'BOOK_RESTAURANT',
          title: 'Confirm Demo Restaurant Reservation',
          description: 'Creates a clearly labelled demo reservation and syncs it to your Calendar.',
          details: [
            { label: 'Restaurant', value: `${rest.name} (${rest.area})` },
            { label: 'Date & Time', value: `${date} at ${time}` },
            { label: 'Party Size', value: `${partySize} Guests` },
            { label: 'Dietary', value: rest.dietary },
          ],
          payload: { restaurantId: rest.id, date, time, partySize },
          status: 'pending',
        };

        return {
          id: `demo-${Date.now()}`,
          role: 'assistant',
          content: `I have prepared your demo reservation at **${rest.name}** for **${partySize} guests** on **${date} at ${time}**. Please confirm below:`,
          timestamp: nowTime,
          modeUsed: 'Smart Demo Mode',
          confirmation: conf,
        };
      }

      const isVegFilter = lower.includes('vegetarian') || lower.includes('veg');
      const searchRes = executeToolCall('searchRestaurants', { dietary: isVegFilter ? 'Pure Veg' : undefined });
      traces.push({ toolName: 'searchRestaurants', args: { dietary: isVegFilter ? 'Pure Veg' : 'All' }, resultSummary: searchRes.summary, verified: true, timestamp: nowTime });

      const cards = searchRes.output
        .map(
          (r: Restaurant, i: number) =>
            `${i + 1}. **${r.name}** — *${r.dietary}* • ${r.cuisine} • ₹${r.avgCostForTwo} for two • ⭐ ${r.rating} (${r.area})`
        )
        .join('\n');

      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content:
          `Here are the ${isVegFilter ? '**vegetarian-friendly** ' : ''}restaurants available in BumbleB:\n\n${cards}\n\n` +
          `💡 *Tip: You can say **"Choose the second one"** or **"Book Dakshin Spice for 2 tomorrow at 7 PM"**.*`,
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        toolTraces: traces,
      };
    }

    // 8. Traffic & Airport Route
    if (lower.includes('airport') || lower.includes('route') || lower.includes('traffic') || lower.includes('cab') || lower.includes('commute')) {
      const dest = lower.includes('airport') ? 'Visakhapatnam Airport (VTZ)' : 'City Center Tech Park';
      const routeRes = executeToolCall('getRouteAndTraffic', { origin: 'MVP Colony', destination: dest });
      traces.push({ toolName: 'getRouteAndTraffic', args: { origin: 'MVP Colony', destination: dest }, resultSummary: routeRes.summary, verified: true, timestamp: nowTime });

      const routeLines = routeRes.output.routes
        .map((r: any) => `- **${r.name}**: **${r.etaMins} mins** (${r.distanceKm} km) — *${r.traffic}* ${r.recommended ? '✅ Recommended' : ''}`)
        .join('\n');
      const mobLines = routeRes.output.mobility
        .map((m: any) => `- **${m.mode}**: ~₹${m.estFare} (${m.etaMins} mins)`)
        .join('\n');

      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content:
          `### Simulated Route & Mobility Options to ${dest}\n*(Note: Traffic & fares below are simulated demo estimates)*\n\n` +
          `**Route Alternatives:**\n${routeLines}\n\n` +
          `**Transportation Options:**\n${mobLines}`,
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        toolTraces: traces,
      };
    }

    // 9. Universal Booking / Scheduling / Reminder Handler ("book gym", "book haircut", "schedule study session", "book yoga", etc.)
    const bookingVerbRegex = /^(?:please\s+|can you\s+|i want to\s+|help me\s+)?(book|reserve|schedule|arrange|set up|setup|add|remind me to|plan)\b/i;
    const isBookingOrScheduleIntent =
      bookingVerbRegex.test(q) ||
      lower.includes('calendar') ||
      lower.includes('meeting') ||
      lower.includes('appointment') ||
      lower.includes('session');

    if (isBookingOrScheduleIntent) {
      // Check if user is only asking to *view* their calendar
      if (
        (lower.startsWith('show') || lower.startsWith('what') || lower.startsWith('do i have') || lower.startsWith('check')) &&
        (lower.includes('calendar') || lower.includes('meeting') || lower.includes('schedule') || lower.includes('events'))
      ) {
        const filterDate = lower.includes('tomorrow') ? TOMORROW_STR : lower.includes('today') ? TODAY_STR : undefined;
        const evRes = executeToolCall('getCalendarEvents', { dateFilter: filterDate });
        traces.push({ toolName: 'getCalendarEvents', args: { dateFilter: filterDate }, resultSummary: evRes.summary, verified: true, timestamp: nowTime });
        const formatted = evRes.output
          .map((e: CalendarEvent) => `- **${e.date} at ${e.startTime}** (${e.durationMinutes}m): **${e.title}** [${e.category}]`)
          .join('\n');
        return {
          id: `demo-${Date.now()}`,
          role: 'assistant',
          content: formatted ? `Here are your scheduled events:\n\n${formatted}` : 'No events found for that date.',
          timestamp: nowTime,
          modeUsed: 'Smart Demo Mode',
          toolTraces: traces,
        };
      }

      // Extract clean activity name from utterances like "book gym", "book a haircut tomorrow at 5pm", "schedule study session"
      let rawSubject = q
        .replace(/^(?:please\s+|can you\s+|i want to\s+|help me\s+)?(?:book|reserve|schedule|arrange|set up|setup|add|remind me to|plan)\s+(?:a\s+|an\s+|my\s+|the\s+)?/i, '')
        .replace(/\b(?:today|tonight|tomorrow|day after tomorrow|next week|for\s+\d+\s*(?:hours?|hrs?|mins?|minutes?)|at\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?|on\s+202\d-\d{2}-\d{2}|in the morning|in the evening|in the afternoon)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (!rawSubject) rawSubject = 'Personal Session';

      // Smart defaults & location enrichment based on activity type
      const subjLower = rawSubject.toLowerCase();
      let formattedTitle = rawSubject.charAt(0).toUpperCase() + rawSubject.slice(1);
      let category: CalendarEvent['category'] = 'Personal';
      let location = '';
      let defaultTime = '17:00';

      if (subjLower.includes('gym') || subjLower.includes('workout') || subjLower.includes('fitness')) {
        formattedTitle = subjLower === 'gym' ? 'Gym Workout Session' : formattedTitle;
        location = 'Gold’s Gym, MVP Colony';
        defaultTime = '07:00';
      } else if (subjLower.includes('study') || subjLower.includes('read') || subjLower.includes('exam')) {
        category = 'Study';
        defaultTime = '16:00';
      } else if (subjLower.includes('meeting') || subjLower.includes('sync') || subjLower.includes('work')) {
        category = 'Work';
        defaultTime = '11:00';
      } else if (subjLower.includes('yoga') || subjLower.includes('meditation') || subjLower.includes('spa')) {
        category = 'Health';
        defaultTime = '07:30';
      } else if (subjLower.includes('haircut') || subjLower.includes('salon')) {
        location = 'Studio 11 Salon, Siripuram';
        defaultTime = '17:30';
      } else if (subjLower.includes('badminton') || subjLower.includes('tennis') || subjLower.includes('court')) {
        location = 'MVP Indoor Sports Arena';
        defaultTime = '18:30';
      }

      const parsed = extractScheduleParams(q, defaultTime, 60);
      const calCheck = executeToolCall('getCalendarEvents', { dateFilter: parsed.date });
      traces.push({ toolName: 'getCalendarEvents', args: { dateFilter: parsed.date }, resultSummary: calCheck.summary, verified: true, timestamp: nowTime });

      const schedRes = executeToolCall('scheduleCustomActivity', {
        activityName: formattedTitle,
        date: parsed.date,
        startTime: parsed.startTime,
        durationMinutes: parsed.durationMinutes,
        location,
        category,
      });
      traces.push({
        toolName: 'scheduleCustomActivity',
        args: { activityName: formattedTitle, date: parsed.date, startTime: schedRes.output.startTime },
        resultSummary: schedRes.summary,
        verified: true,
        timestamp: nowTime,
      });

      const missingHint = !parsed.explicitTime
        ? `\n\n💡 *Since you didn't specify a time, I picked a conflict-free slot on **${parsed.date} at ${schedRes.output.startTime}**. You can adjust the date/time right in the card below or reply naturally (e.g., **"tomorrow at 6 pm"**).*`
        : '';

      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content:
          `I checked your Calendar and prepared your **${formattedTitle}** booking${location ? ` at **${location}**` : ''} for **${parsed.date} at ${schedRes.output.startTime}** (${parsed.durationMinutes} mins).` +
          missingHint,
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        toolTraces: traces,
        confirmation: schedRes.confirmation,
      };
    }

    // 10. Universal General-Knowledge, Advice, Productivity, Fitness & Everyday Assistant Engine
    // Handles ANY open-ended question without ever returning a dead-end menu!
    let smartReply = '';
    let suggestedActivity: { title: string; category: CalendarEvent['category']; duration: number } | null = null;

    if (lower.includes('compound interest')) {
      smartReply =
        "**Compound Interest** is interest earned on both your initial principal and previously accumulated interest (*\"interest on interest\"*).\n\n" +
        "**Formula:** $A = P(1 + r/n)^{nt}$\n" +
        "- **Example:** ₹10,000 invested at **10% annually**: Year 1 → ₹11,000 | Year 2 → ₹12,100 | Year 3 → ₹13,310.";
    } else if (lower.includes('saving') && lower.includes('investing')) {
      smartReply =
        "**Saving vs. Investing:**\n" +
        "- **Saving** keeps cash liquid and safe (bank accounts, emergency funds) for near-term goals with minimal risk.\n" +
        "- **Investing** deploys capital into assets (index funds, equities, bonds) to beat inflation and compound wealth over 5+ years.";
    } else if (lower.includes('workout') || lower.includes('gym') || lower.includes('exercise') || lower.includes('fitness')) {
      smartReply =
        "### Practical 3-Day Balanced Gym Routine\n" +
        "- **Day 1 (Push — Chest, Shoulders, Triceps):** Bench Press 3×10, Overhead Dumbbell Press 3×10, Tricep Pushdowns 3×12, 15m incline walk.\n" +
        "- **Day 2 (Pull — Back & Biceps):** Lat Pulldowns 3×10, Seated Cable Rows 3×10, Dumbbell Curls 3×12, Face Pulls 3×15.\n" +
        "- **Day 3 (Legs & Core):** Goblet/Barbell Squats 3×10, Romanian Deadlifts 3×10, Walking Lunges 3×12, Plank 3×45s.\n\n" +
        "Want me to schedule your next **Gym Workout Session** on your Calendar?";
      suggestedActivity = { title: 'Gym Workout Session', category: 'Personal', duration: 60 };
    } else if (lower.includes('organize my day') || lower.includes('productive') || lower.includes('plan my day') || lower.includes('weekend')) {
      const todayEvs = ctx.events.filter((e) => e.date === TODAY_STR);
      smartReply =
        `### Personalized Daily Plan (Based on Your BumbleB Schedule)\n` +
        `You currently have **${todayEvs.length} event(s)** on today's calendar${todayEvs[0] ? ` (starting with **${todayEvs[0].title}** at **${todayEvs[0].startTime}**)` : ''}.\n\n` +
        `1. **Morning Deep Work (09:00 – 10:30):** Tackle your highest-leverage task before meetings.\n` +
        `2. **Midday Admin & Bills (13:30 – 14:00):** Review your ${ctx.bills.filter((b) => b.status === 'unpaid').length} unpaid bills (₹${ctx.pendingBillsTotal.toLocaleString()}).\n` +
        `3. **Evening Recharge (19:00 onwards):** Keep evenings light for fitness, reading, or dinner with friends.`;
      suggestedActivity = { title: 'Deep Work Focus Block', category: 'Work', duration: 90 };
    } else if (lower.includes('email') || lower.includes('write ') || lower.includes('draft ')) {
      const topic = q.replace(/^(?:write|draft)\s+(?:an?\s+)?(?:email\s+)?(?:to\s+|about\s+|for\s+)?/i, '').trim() || 'Project Update';
      smartReply =
        `Here is a clean, professional draft for **${topic}**:\n\n` +
        `> **Subject:** Update regarding ${topic}\n>\n` +
        `> Hi Team,\n>\n` +
        `> I wanted to share a quick update on **${topic}**. Everything is progressing on schedule, and our key milestones are lined up for completion this week. Please let me know if you'd like to review any details together.\n>\n` +
        `> Best regards,\n> BumbleB User`;
    } else if (lower.includes('cook') || lower.includes('recipe') || lower.includes('meal') || lower.includes('eat')) {
      smartReply =
        "### Quick 20-Minute Healthy Dinner Ideas\n" +
        "1. **High-Protein Paneer & Bell Pepper Stir-Fry:** Sauté cubed paneer, bell peppers, garlic, soy sauce, and black pepper; serve with steamed rice or roti.\n" +
        "2. **Mediterranean Chickpea Bowl:** Toss chickpeas, cucumber, cherry tomatoes, olive oil, lemon juice, and roasted cumin.\n" +
        "3. **One-Pot Moong Dal Khichdi:** Pressure-cook yellow moong dal, rice, turmeric, and ghee for a light, comforting meal.\n\n" +
        "Prefer dining out? Ask *'Find a restaurant'* to browse BumbleB's dining options.";
    } else if (lower.includes('save money') || lower.includes('invest') || lower.includes('inflation')) {
      smartReply =
        `### Smart Money & Inflation Guide\n` +
        `- **What is Inflation?** It's the gradual rise in prices over time, reducing the purchasing power of idle cash.\n` +
        `- **Actionable Rule (50/30/20):** With your current monthly income of **₹${ctx.monthlyIncome.toLocaleString()}**, aim to keep fixed needs under **₹${Math.round(ctx.monthlyIncome * 0.5).toLocaleString()}**, wants under **₹${Math.round(ctx.monthlyIncome * 0.3).toLocaleString()}**, and automate **₹${Math.round(ctx.monthlyIncome * 0.2).toLocaleString()}/month** into diversified index funds or high-yield savings.`;
    } else {
      // Dynamic, topic-aware explanation for ANY arbitrary question
      const cleanTopic = q.replace(/\?+$/, '').trim();
      smartReply =
        `### BumbleB Concierge Answer: "${cleanTopic}"\n` +
        `Here is a clear breakdown to help you with **${cleanTopic}**:\n\n` +
        `1. **Core Concept:** Every effective approach to *${cleanTopic.toLowerCase()}* starts by clarifying your exact goal, constraints (time, budget, or resources), and desired outcome.\n` +
        `2. **Actionable Steps:**\n` +
        `   - **Step 1 — Define the target:** Break the task into a concrete 30-to-60 minute milestone.\n` +
        `   - **Step 2 — Check resources:** Your current BumbleB available balance is **₹${ctx.availableBalance.toLocaleString()}** and you have open calendar windows tomorrow.\n` +
        `   - **Step 3 — Execute & track:** Turn this into a scheduled habit or checklist item so it doesn't slip.\n\n` +
        `*Tip: If you'd like live generative AI answers for nuanced essays or code alongside BumbleB's tools, you can also connect a free Gemini API key in **Settings** anytime.*`;
      suggestedActivity = { title: cleanTopic.slice(0, 42), category: 'Personal', duration: 60 };
    }

    if (suggestedActivity) {
      const schedRes = executeToolCall('scheduleCustomActivity', {
        activityName: suggestedActivity.title,
        date: TOMORROW_STR,
        startTime: '17:00',
        durationMinutes: suggestedActivity.duration,
        category: suggestedActivity.category,
      });
      return {
        id: `demo-${Date.now()}`,
        role: 'assistant',
        content: smartReply,
        timestamp: nowTime,
        modeUsed: 'Smart Demo Mode',
        isGeneralKnowledge: true,
        confirmation: schedRes.confirmation,
      };
    }

    return {
      id: `demo-${Date.now()}`,
      role: 'assistant',
      content: smartReply,
      timestamp: nowTime,
      modeUsed: 'Smart Demo Mode',
      isGeneralKnowledge: true,
    };
  };

  const handleSendMessage = async (overrideText?: string) => {
    const textToSend = (overrideText ?? input).trim();
    if (!textToSend || isProcessing) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput('');
    setIsProcessing(true);

    try {
      let assistantReply: ChatMessage | null = null;
      if (ctx.geminiApiKey) {
        assistantReply = await runGeminiAIMode(textToSend);
      }
      if (!assistantReply) {
        await new Promise((r) => setTimeout(r, 350));
        assistantReply = runSmartDemoMode(textToSend);
      }
      setMessages((prev) => [...prev, assistantReply!]);
    } finally {
      setIsProcessing(false);
    }
  };

  const quickPrompts = [
    'Book gym',
    'Can I afford a laptop worth ₹40,000? Also show my upcoming bills.',
    'Plan a dinner with my friends and make sure I get home by 9 PM.',
    'Schedule a study session tomorrow at 4 PM for two hours.',
    'Show my upcoming bills and pay the electricity bill.',
    'Split ₹4,500 by 4',
    'Give me a 3-day workout plan',
    'Help me find a route to the airport.',
    'What is compound interest?',
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-7.5rem)] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Concierge Top Header */}
      <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shadow-sm">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-base">BumbleB AI Concierge</h2>
              {ctx.geminiApiKey ? (
                <span className="px-2 py-0.5 text-xs rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                  Gemini 2.5 Flash Live
                </span>
              ) : (
                <span className="px-2 py-0.5 text-xs rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30">
                  Smart Demo Mode
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Autonomous Multi-Tool Orchestrator • Connected to all 8 BumbleB modules
            </p>
          </div>
        </div>

        {/* Active Context Pill */}
        <div className="flex items-center gap-2 text-xs">
          {convContext.selectedRestaurant && (
            <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 border border-slate-700">
              Context: {convContext.selectedRestaurant.name}
            </span>
          )}
          <button
            onClick={() => ctx.setActiveRoute('settings')}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition"
          >
            <Key className="w-3.5 h-3.5 text-amber-400" />
            {ctx.geminiApiKey ? 'API Key Active' : 'Connect Gemini Key'}
          </button>
        </div>
      </div>

      {/* Fallback / Status Banner */}
      {ctx.aiStatusMessage && (
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            {ctx.aiStatusMessage}
          </span>
          <button onClick={() => ctx.setAiStatusMessage(null)} className="text-amber-700 hover:underline font-medium">
            Dismiss
          </button>
        </div>
      )}

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            {/* Role & Mode Meta */}
            <div className="flex items-center gap-2 mb-1 px-1">
              <span className="text-[11px] font-semibold text-slate-500">
                {msg.role === 'user' ? 'You' : 'BumbleB Concierge'} • {msg.timestamp}
              </span>
              {msg.role === 'assistant' && msg.modeUsed && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200/70 text-slate-700 font-medium">
                  {msg.modeUsed}
                </span>
              )}
              {msg.isGeneralKnowledge && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                  General Assistant
                </span>
              )}
            </div>

            {/* Bubble */}
            <div
              className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line shadow-sm ${
                msg.role === 'user'
                  ? 'bg-slate-900 text-white rounded-br-sm'
                  : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
              }`}
            >
              {msg.content}
            </div>

            {/* Tool Execution Trace Accordion */}
            {msg.toolTraces && msg.toolTraces.length > 0 && (
              <div className="mt-2 w-full max-w-2xl">
                <button
                  onClick={() =>
                    setExpandedTraces((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                  }
                  className="text-xs text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-medium shadow-2xs"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    Agent Execution Trace ({msg.toolTraces.length} tool{msg.toolTraces.length > 1 ? 's' : ''} verified)
                  </span>
                  {expandedTraces[msg.id] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {expandedTraces[msg.id] && (
                  <div className="mt-1.5 bg-white border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                    {msg.toolTraces.map((tr, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="flex items-center justify-between font-mono text-[11px] text-indigo-700">
                          <span>⚙️ {tr.toolName}()</span>
                          <span className="text-emerald-600 font-sans font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        </div>
                        <p className="text-slate-600 mt-0.5">{tr.resultSummary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Interactive Confirmation Card for Consequential Actions */}
            {msg.confirmation && (
              <div className="mt-2.5 w-full max-w-xl bg-amber-50/70 border border-amber-300 rounded-xl p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-bold text-amber-800">
                      Action Confirmation Required
                    </span>
                    <h4 className="font-semibold text-slate-900 text-sm mt-0.5">{msg.confirmation.title}</h4>
                    <p className="text-xs text-slate-600 mt-0.5">{msg.confirmation.description}</p>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                </div>

                <div className="mt-3 bg-white rounded-lg border border-amber-200/80 p-2.5 space-y-1.5 text-xs">
                  {msg.confirmation.details.map((d, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span className="text-slate-500">{d.label}:</span>
                      <span className="font-medium text-slate-900">{d.value}</span>
                    </div>
                  ))}
                  {msg.confirmation.editableSchedule && msg.confirmation.status === 'pending' && (() => {
                    const liveConflict = ctx.checkCalendarConflict(
                      msg.confirmation.editableSchedule.date,
                      msg.confirmation.editableSchedule.startTime,
                      msg.confirmation.editableSchedule.durationMinutes
                    );
                    return (
                      <div className="pt-2 mt-2 border-t border-slate-100 space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-0.5">Date</label>
                            <input
                              type="date"
                              value={msg.confirmation.editableSchedule.date}
                              onChange={(e) => handleUpdateConfirmationSchedule(msg.id, { date: e.target.value })}
                              className="w-full px-2 py-1 rounded border border-slate-200 text-xs text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-0.5">Time</label>
                            <input
                              type="time"
                              value={msg.confirmation.editableSchedule.startTime}
                              onChange={(e) => handleUpdateConfirmationSchedule(msg.id, { startTime: e.target.value })}
                              className="w-full px-2 py-1 rounded border border-slate-200 text-xs text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-0.5">Mins</label>
                            <input
                              type="number"
                              min="15"
                              step="15"
                              value={msg.confirmation.editableSchedule.durationMinutes}
                              onChange={(e) =>
                                handleUpdateConfirmationSchedule(msg.id, { durationMinutes: Number(e.target.value) || 60 })
                              }
                              className="w-full px-2 py-1 rounded border border-slate-200 text-xs text-slate-900"
                            />
                          </div>
                        </div>
                        {liveConflict && (
                          <div className="text-[11px] text-amber-800 bg-amber-100/80 px-2.5 py-1 rounded flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>Overlaps with &ldquo;{liveConflict.title}&rdquo; ({liveConflict.startTime})</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {msg.confirmation.status === 'pending' ? (
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      onClick={() => handleConfirmAction(msg.id, msg.confirmation!)}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold rounded-lg text-xs flex items-center gap-1.5 transition shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" /> Confirm & Execute
                    </button>
                    <button
                      onClick={() => handleCancelAction(msg.id)}
                      className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-medium rounded-lg text-xs transition"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="mt-2.5 text-xs font-semibold">
                    {msg.confirmation.status === 'confirmed' ? (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Confirmed & Executed
                      </span>
                    ) : (
                      <span className="text-slate-500">Cancelled by user</span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {isProcessing && (
          <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200 rounded-xl px-4 py-3 w-fit">
            <RefreshCw className="w-4 h-4 animate-spin text-amber-500" />
            <span>Concierge is orchestrating tools & verifying data...</span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Quick Scenario Prompts */}
      <div className="px-4 py-2 bg-white border-t border-slate-100 flex items-center gap-2 overflow-x-auto">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
          Test Prompts:
        </span>
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(qp)}
            disabled={isProcessing}
            className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-slate-100 hover:bg-amber-100 hover:text-amber-950 text-slate-700 transition border border-slate-200/80"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="p-3.5 bg-white border-t border-slate-200 flex items-center gap-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Concierge anything — finances, dinner plans, routes, bills, calendar, or general questions..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100 focus:bg-white border border-transparent focus:border-amber-500 outline-none text-sm text-slate-900 transition"
        />
        <button
          type="submit"
          disabled={!input.trim() || isProcessing}
          className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-semibold text-sm flex items-center gap-2 transition shadow-sm"
        >
          <span>Send</span>
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

// ============================================================================
// 8. DASHBOARD VIEW
// ============================================================================

const DashboardView: React.FC<{ onLaunchConciergePrompt: (prompt: string) => void }> = ({
  onLaunchConciergePrompt,
}) => {
  const ctx = useBumbleB();
  const [quickAsk, setQuickAsk] = useState('');

  const unpaidBills = ctx.bills.filter((b) => b.status === 'unpaid');
  const todayEvents = ctx.events.filter((e) => e.date === TODAY_STR);
  const totalBookingsCount =
    ctx.restaurantBookings.length + ctx.travelBookings.length + ctx.healthAppointments.length;

  return (
    <div className="space-y-6">
      {/* Hero Concierge Command Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-md border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-xs font-bold">
                BumbleB Unified OS
              </span>
              <span className="text-xs text-slate-300">Tuesday, Dec 8, 2026 • Visakhapatnam</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              One intelligent assistant for your entire day.
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              Ask Concierge to plan multi-step errands, check affordability against upcoming bills, or explore all 8 connected services below.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <TrustBadge type={ctx.geminiApiKey ? 'ai_live' : 'demo_ai'} />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (quickAsk.trim()) onLaunchConciergePrompt(quickAsk.trim());
          }}
          className="mt-5 flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Sparkles className="w-4 h-4 text-amber-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={quickAsk}
              onChange={(e) => setQuickAsk(e.target.value)}
              placeholder='Try: "Plan a dinner with my friends and make sure I get home by 9 PM"'
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white placeholder-slate-400 text-sm focus:bg-white/15 focus:border-amber-400 outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            <span>Ask Concierge</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Live Key Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => ctx.setActiveRoute('finance')}
          className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-amber-400 cursor-pointer transition shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>AVAILABLE BALANCE</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            ₹{ctx.availableBalance.toLocaleString()}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-emerald-600 font-medium">
              +₹{(ctx.monthlyIncome - ctx.monthlyExpenses).toLocaleString()} surplus
            </span>
            <TrustBadge type="user_data" label="Synced" />
          </div>
        </div>

        <div
          onClick={() => ctx.setActiveRoute('payments')}
          className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-amber-400 cursor-pointer transition shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>UPCOMING UNPAID BILLS</span>
            <CreditCard className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            ₹{ctx.pendingBillsTotal.toLocaleString()}
          </div>
          <div className="mt-2 text-xs text-slate-600">
            {unpaidBills.length} bill{unpaidBills.length === 1 ? '' : 's'} awaiting payment
          </div>
        </div>

        <div
          onClick={() => ctx.setActiveRoute('calendar')}
          className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-amber-400 cursor-pointer transition shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>TODAY'S SCHEDULE</span>
            <CalendarIcon className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {todayEvents.length} Event{todayEvents.length === 1 ? '' : 's'}
          </div>
          <div className="mt-2 text-xs text-slate-600 truncate">
            {todayEvents[0] ? `Next: ${todayEvents[0].startTime} ${todayEvents[0].title}` : 'No events scheduled today'}
          </div>
        </div>

        <div
          onClick={() => ctx.setActiveRoute('aggregator')}
          className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-amber-400 cursor-pointer transition shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>ACTIVE DEMO BOOKINGS</span>
            <Compass className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{totalBookingsCount}</div>
          <div className="mt-2 text-xs text-slate-600">
            {ctx.restaurantBookings.length} Dining • {ctx.travelBookings.length} Travel • {ctx.healthAppointments.length} Health
          </div>
        </div>
      </div>

      {/* Quick Service Aggregator Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900">Centralized Service Modules</h2>
          <button
            onClick={() => ctx.setActiveRoute('aggregator')}
            className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1"
          >
            Open Full Aggregator <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {[
            { id: 'finance', label: 'Finance', icon: Wallet, color: 'text-emerald-600 bg-emerald-50' },
            { id: 'payments', label: 'Payments', icon: CreditCard, color: 'text-amber-600 bg-amber-50' },
            { id: 'calendar', label: 'Calendar', icon: CalendarIcon, color: 'text-indigo-600 bg-indigo-50' },
            { id: 'restaurants', label: 'Dining', icon: Utensils, color: 'text-rose-600 bg-rose-50' },
            { id: 'travel', label: 'Travel', icon: Plane, color: 'text-sky-600 bg-sky-50' },
            { id: 'health', label: 'Health', icon: Stethoscope, color: 'text-teal-600 bg-teal-50' },
            { id: 'mobility', label: 'Mobility', icon: Car, color: 'text-purple-600 bg-purple-50' },
            { id: 'aggregator', label: 'Compare', icon: Layers, color: 'text-slate-700 bg-slate-100' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => ctx.setActiveRoute(item.id as NavRoute)}
                className="bg-white p-3.5 rounded-xl border border-slate-200 hover:border-amber-400 hover:shadow-sm flex flex-col items-center gap-2 transition"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-800">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Split: Upcoming Schedule & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 text-sm">Upcoming Calendar & Bookings</h3>
            <button onClick={() => ctx.setActiveRoute('calendar')} className="text-xs text-amber-700 font-semibold">
              Manage
            </button>
          </div>
          <div className="space-y-2.5">
            {ctx.events.slice(0, 5).map((ev) => (
              <div key={ev.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm text-slate-900">{ev.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {ev.date} • {ev.startTime} ({ev.durationMinutes} mins) {ev.location ? `• ${ev.location}` : ''}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700">
                  {ev.category}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 text-sm">Recent Shared Ledger Activity</h3>
            <button onClick={() => ctx.setActiveRoute('finance')} className="text-xs text-amber-700 font-semibold">
              Full Ledger
            </button>
          </div>
          <div className="space-y-2.5">
            {ctx.transactions.slice(0, 5).map((tx) => (
              <div key={tx.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm text-slate-900">{tx.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {tx.date} • {tx.category} {tx.reference ? `• Ref: ${tx.reference}` : ''}
                  </div>
                </div>
                <span className={`font-bold text-sm ${tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}`}>
                  {tx.type === 'income' ? '+' : '-'}₹{tx.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 9. CENTRALIZED SERVICE AGGREGATOR HUB (DISCOVER, FILTER & COMPARE)
// ============================================================================

const AggregatorHubView: React.FC = () => {
  const ctx = useBumbleB();
  const [categoryTab, setCategoryTab] = useState<'all' | 'restaurants' | 'travel' | 'health'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  const filteredRestaurants = ctx.restaurants.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.cuisine.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.area.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesVeg = !vegOnly || r.dietary === 'Pure Veg' || r.dietary === 'Vegan Friendly';
    return matchesSearch && matchesVeg;
  });

  const filteredTravel = ctx.travelOptions.filter(
    (t) =>
      t.operator.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.to.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.mode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDoctors = ctx.doctors.filter(
    (d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.specialty.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.area.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Centralized Service Aggregator</h1>
            <TrustBadge type="simulated" label="Simulated Demo Catalog" />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Discover, filter, and compare options side-by-side across Dining, Travel, and Healthcare in one unified place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search services, cuisines, destinations..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs w-64 focus:border-amber-500 outline-none"
            />
          </div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 px-3 py-2 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={vegOnly}
              onChange={(e) => setVegOnly(e.target.checked)}
              className="rounded text-amber-500"
            />
            Veg / Vegan Only
          </label>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto">
        {[
          { id: 'all', label: 'All Services' },
          { id: 'restaurants', label: `Restaurants (${filteredRestaurants.length})` },
          { id: 'travel', label: `Travel (${filteredTravel.length})` },
          { id: 'health', label: `Doctors & Clinics (${filteredDoctors.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setCategoryTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              categoryTab === tab.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Side-by-Side Comparison Tray */}
      {ctx.compareItems.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Side-by-Side Comparison ({ctx.compareItems.length}/3 selected)
            </span>
            <button onClick={ctx.clearCompareItems} className="text-xs text-amber-800 hover:underline font-medium">
              Clear All
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {ctx.compareItems.map(({ type, item }) => (
              <div key={`${type}-${item.id}`} className="bg-white p-3.5 rounded-xl border border-amber-200 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="uppercase font-bold text-[10px] text-amber-700">{type}</span>
                  <button
                    onClick={() => ctx.toggleCompareItem(type, item)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="font-bold text-slate-900 text-sm">{item.name || item.operator}</div>
                {type === 'restaurant' && (
                  <>
                    <div>Cuisine: {item.cuisine} ({item.dietary})</div>
                    <div>Est. Cost for Two: <strong>₹{item.avgCostForTwo}</strong> • ⭐ {item.rating}</div>
                  </>
                )}
                {type === 'travel' && (
                  <>
                    <div>{item.from} → {item.to}</div>
                    <div>Duration: <strong>{item.durationMinutes}m</strong> • Price: <strong>₹{item.price}</strong></div>
                  </>
                )}
                {type === 'doctor' && (
                  <>
                    <div>{item.specialty} • {item.experienceYears} yrs exp</div>
                    <div>Fee: <strong>₹{item.fee}</strong> • ⭐ {item.rating}</div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Aggregated Cards Grid */}
      {(categoryTab === 'all' || categoryTab === 'restaurants') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Utensils className="w-4 h-4 text-rose-600" /> Dining & Restaurants
            </h2>
            <button onClick={() => ctx.setActiveRoute('restaurants')} className="text-xs font-semibold text-amber-700">
              Full Dining Module →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredRestaurants.map((r) => {
              const isCompared = ctx.compareItems.some((c) => c.type === 'restaurant' && c.item.id === r.id);
              return (
                <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between shadow-sm">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className={`px-2 py-0.5 rounded font-medium ${r.dietary === 'Pure Veg' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
                        {r.dietary}
                      </span>
                      <span className="font-semibold text-amber-600">⭐ {r.rating}</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm">{r.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{r.cuisine} • {r.area}</p>
                    <p className="text-xs font-semibold text-slate-800 mt-2">₹{r.avgCostForTwo} for two</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      onClick={() => ctx.setActiveRoute('restaurants')}
                      className="flex-1 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                    >
                      Book Table
                    </button>
                    <button
                      onClick={() => ctx.toggleCompareItem('restaurant', r)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        isCompared ? 'bg-amber-100 border-amber-400 text-amber-900' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {isCompared ? 'Added' : 'Compare'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(categoryTab === 'all' || categoryTab === 'travel') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Plane className="w-4 h-4 text-sky-600" /> Travel & Intercity Transit
            </h2>
            <button onClick={() => ctx.setActiveRoute('travel')} className="text-xs font-semibold text-amber-700">
              Full Travel Search →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredTravel.slice(0, 3).map((t) => {
              const isCompared = ctx.compareItems.some((c) => c.type === 'travel' && c.item.id === t.id);
              return (
                <div key={t.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between shadow-sm">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 font-semibold">{t.mode}</span>
                      <span className="text-slate-500">{t.durationMinutes} mins</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm">{t.operator}</h3>
                    <p className="text-xs text-slate-600 mt-1">{t.from} → {t.to}</p>
                    <p className="text-sm font-bold text-slate-900 mt-2">₹{t.price.toLocaleString()}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      onClick={() => ctx.setActiveRoute('travel')}
                      className="flex-1 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                    >
                      Select
                    </button>
                    <button
                      onClick={() => ctx.toggleCompareItem('travel', t)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        isCompared ? 'bg-amber-100 border-amber-400 text-amber-900' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {isCompared ? 'Added' : 'Compare'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(categoryTab === 'all' || categoryTab === 'health') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-teal-600" /> Doctors & Wellness Clinics
            </h2>
            <button onClick={() => ctx.setActiveRoute('health')} className="text-xs font-semibold text-amber-700">
              Full Health Directory →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredDoctors.map((d) => {
              const isCompared = ctx.compareItems.some((c) => c.type === 'doctor' && c.item.id === d.id);
              return (
                <div key={d.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between shadow-sm">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 text-xs font-medium">{d.specialty}</span>
                    <h3 className="font-bold text-slate-900 text-sm mt-1.5">{d.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{d.clinic}</p>
                    <p className="text-xs font-semibold text-slate-800 mt-2">Consultation: ₹{d.fee}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      onClick={() => ctx.setActiveRoute('health')}
                      className="flex-1 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                    >
                      Book Visit
                    </button>
                    <button
                      onClick={() => ctx.toggleCompareItem('doctor', d)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        isCompared ? 'bg-amber-100 border-amber-400 text-amber-900' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {isCompared ? 'Added' : 'Compare'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 10. FINANCE MODULE (SHARED DATA + AFFORDABILITY CALCULATOR + ADD EXPENSE)
// ============================================================================

const FinanceView: React.FC = () => {
  const ctx = useBumbleB();
  const [goalName, setGoalName] = useState('Ultrabook Laptop');
  const [goalAmount, setGoalAmount] = useState<number>(40000);
  const [safetyBuffer, setSafetyBuffer] = useState<number>(25000);

  // Add new expense/income form
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txCategory, setTxCategory] = useState<Transaction['category']>('Food & Dining');

  const afterBills = ctx.availableBalance - ctx.pendingBillsTotal;
  const safeDiscretionary = afterBills - safetyBuffer;
  const canAfford = safeDiscretionary >= goalAmount;

  const handleAddRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(txAmount);
    if (!txTitle.trim() || isNaN(num) || num <= 0) return;
    ctx.addTransaction({
      title: txTitle.trim(),
      amount: num,
      type: txType,
      category: txCategory,
      date: TODAY_STR,
    });
    setTxTitle('');
    setTxAmount('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Finance & Affordability Engine</h1>
          <p className="text-xs text-slate-500">Live figures synchronized with Payments, Travel, and Concierge.</p>
        </div>
        <TrustBadge type="user_data" />
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">AVAILABLE BALANCE</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">₹{ctx.availableBalance.toLocaleString()}</div>
          <span className="text-xs text-slate-500">Starting ₹48,500 + Net Cashflow</span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">DECEMBER INCOME / EXPENSE</span>
          <div className="text-lg font-bold text-emerald-600 mt-1">+₹{ctx.monthlyIncome.toLocaleString()}</div>
          <div className="text-sm font-semibold text-rose-600">-₹{ctx.monthlyExpenses.toLocaleString()}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <span className="text-xs text-slate-500 font-medium">UNPAID BILLS COMMITMENT</span>
          <div className="text-2xl font-bold text-amber-600 mt-1">₹{ctx.pendingBillsTotal.toLocaleString()}</div>
          <span className="text-xs text-slate-500">Automatically deducted in affordability check</span>
        </div>
      </div>

      {/* Interactive Affordability Calculator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Calculator className="w-5 h-5 text-amber-500" />
          <h2 className="font-bold text-slate-900 text-base">Interactive Affordability Calculator</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Planned Purchase / Goal</label>
              <input
                type="text"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Item Cost (₹)</label>
                <input
                  type="number"
                  value={goalAmount}
                  onChange={(e) => setGoalAmount(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Buffer (₹)</label>
                <input
                  type="number"
                  value={safetyBuffer}
                  onChange={(e) => setSafetyBuffer(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
          </div>

          <div className={`p-5 rounded-xl border ${canAfford ? 'bg-emerald-50/70 border-emerald-200' : 'bg-amber-50/70 border-amber-200'}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-sm text-slate-900">
                {canAfford ? '✅ Affordable Within Safe Budget' : '⚠️ Exceeds Safe Discretionary Budget'}
              </span>
            </div>
            <div className="space-y-1 text-xs text-slate-700">
              <div className="flex justify-between"><span>Available Balance:</span><span>₹{ctx.availableBalance.toLocaleString()}</span></div>
              <div className="flex justify-between"><span>Less Pending Unpaid Bills:</span><span>−₹{ctx.pendingBillsTotal.toLocaleString()}</span></div>
              <div className="flex justify-between"><span>Less Emergency Safety Buffer:</span><span>−₹{safetyBuffer.toLocaleString()}</span></div>
              <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-300/60">
                <span>Safe Discretionary Cash:</span>
                <span>₹{safeDiscretionary.toLocaleString()}</span>
              </div>
            </div>
            <p className="text-xs text-slate-600 mt-3">
              Assumption: Protects ₹{safetyBuffer.toLocaleString()} emergency reserve and reserves ₹{ctx.pendingBillsTotal.toLocaleString()} for all unpaid bills before evaluating "{goalName}".
            </p>
          </div>
        </div>
      </div>

      {/* Add Transaction + Transaction History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleAddRecord} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3 h-fit">
          <h3 className="font-bold text-slate-900 text-sm">Log Financial Entry</h3>
          <input
            type="text"
            required
            placeholder="Description (e.g., Freelance Design)"
            value={txTitle}
            onChange={(e) => setTxTitle(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="number"
            required
            min="1"
            placeholder="Amount in ₹"
            value={txAmount}
            onChange={(e) => setTxAmount(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="expense">Expense (-)</option>
              <option value="income">Income (+)</option>
            </select>
            <select
              value={txCategory}
              onChange={(e) => setTxCategory(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option>Food & Dining</option>
              <option>Utilities & Bills</option>
              <option>Travel & Transit</option>
              <option>Healthcare</option>
              <option>Shopping</option>
              <option>Salary & Income</option>
            </select>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">
            Add to Shared Ledger
          </button>
        </form>

        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200">
          <h3 className="font-bold text-slate-900 text-sm mb-3">Complete Transaction Ledger ({ctx.transactions.length})</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {ctx.transactions.map((tx) => (
              <div key={tx.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-slate-900">{tx.title}</div>
                  <div className="text-slate-500">{tx.date} • {tx.category} {tx.reference ? `• Ref: ${tx.reference}` : ''}</div>
                </div>
                <span className={`font-bold text-sm ${tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}`}>
                  {tx.type === 'income' ? '+' : '-'}₹{tx.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 11. PAYMENTS MODULE (BILL DETAILS + EXPLICIT CONFIRMATION + SIMULATED PAY)
// ============================================================================

const PaymentsView: React.FC = () => {
  const ctx = useBumbleB();
  const [confirmBill, setConfirmBill] = useState<Bill | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handlePayConfirmed = () => {
    if (!confirmBill) return;
    const res = ctx.executeBillPayment(confirmBill.id);
    setFeedback(res.message + (res.ref ? ` Reference: ${res.ref}` : ''));
    setConfirmBill(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Bills & Simulated Payments</h1>
          <p className="text-xs text-slate-500">All payments execute simulated ledger transfers with verifiable reference IDs.</p>
        </div>
        <TrustBadge type="simulated" label="Simulated Payment Gateway (No Real Money)" />
      </div>

      {feedback && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between">
          <span className="font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {feedback}
          </span>
          <button onClick={() => setFeedback(null)} className="underline">Dismiss</button>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmBill && (
        <div className="fixed inset-0 bg-slate-950/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Confirm Simulated Bill Payment</h3>
            <p className="text-xs text-slate-500 mt-1">
              This will deduct ₹{confirmBill.amount.toLocaleString()} from your BumbleB demo balance and generate a simulated receipt.
            </p>
            <div className="my-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-slate-500">Biller:</span><span className="font-semibold">{confirmBill.biller}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Account No:</span><span className="font-mono">{confirmBill.accountNumber}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Amount:</span><span className="font-bold text-slate-900">₹{confirmBill.amount.toLocaleString()}</span></div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmBill(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handlePayConfirmed}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
              >
                Confirm Simulated Payment
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ctx.bills.map((b) => (
          <div key={b.id} className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-sm">
            <div>
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                  {b.category}
                </span>
                {b.status === 'paid' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Paid • {b.transactionRef}
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                    Due {b.dueDate}
                  </span>
                )}
              </div>
              <h3 className="font-bold text-slate-900 text-base mt-3">{b.biller}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Account: {b.accountNumber}</p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xl font-bold text-slate-900">₹{b.amount.toLocaleString()}</span>
              {b.status === 'unpaid' ? (
                <button
                  onClick={() => setConfirmBill(b)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  Pay Now (Simulated)
                </button>
              ) : (
                <span className="text-xs text-emerald-700 font-medium">Settled on {b.paidAt}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 12. CALENDAR MODULE (CRUD + CONFLICT DETECTION + CROSS-MODULE SYNC)
// ============================================================================

const CalendarView: React.FC = () => {
  const ctx = useBumbleB();
  const [selectedDate, setSelectedDate] = useState(TODAY_STR);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('16:00');
  const [duration, setDuration] = useState(60);
  const [category, setCategory] = useState<CalendarEvent['category']>('Study');
  const [statusMsg, setStatusMsg] = useState<{ text: string; warn?: boolean } | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = ctx.addCalendarEvent({
      title: title.trim(),
      date: selectedDate,
      startTime,
      durationMinutes: duration,
      category,
    });
    setStatusMsg({ text: res.message, warn: Boolean(res.conflict) });
    setTitle('');
  };

  const sortedEvents = [...ctx.events].sort((a, b) =>
    `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Smart Calendar & Schedule</h1>
          <p className="text-xs text-slate-500">Automatically receives reservations, flights, and doctor appointments.</p>
        </div>
        <TrustBadge type="user_data" />
      </div>

      {statusMsg && (
        <div className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${statusMsg.warn ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="underline font-medium">Dismiss</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleCreate} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3 h-fit">
          <h3 className="font-bold text-slate-900 text-sm">Add Calendar Event</h3>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Event Title</label>
            <input
              type="text"
              required
              placeholder="e.g., Study Session"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Duration (mins)</label>
              <input
                type="number"
                min="15"
                step="15"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option>Work</option>
                <option>Study</option>
                <option>Personal</option>
                <option>Dining</option>
                <option>Travel</option>
                <option>Health</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs">
            Create Event
          </button>
        </form>

        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <h3 className="font-bold text-slate-900 text-sm">All Scheduled Events ({sortedEvents.length})</h3>
          {sortedEvents.map((ev) => (
            <div key={ev.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">{ev.title}</span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-white border border-slate-200 text-slate-700">
                    {ev.category}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  📅 {ev.date} • ⏰ {ev.startTime} ({ev.durationMinutes} mins) {ev.location ? `• 📍 ${ev.location}` : ''}
                </div>
                {ev.notes && <div className="text-[11px] text-amber-800 mt-0.5">{ev.notes}</div>}
              </div>
              <button
                onClick={() => ctx.deleteCalendarEvent(ev.id)}
                title="Delete event"
                className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 13. RESTAURANTS MODULE (DISCOVERY, SAMPLE MENUS, RESERVATION & HISTORY)
// ============================================================================

const RestaurantsView: React.FC = () => {
  const ctx = useBumbleB();
  const [dietFilter, setDietFilter] = useState<'ALL' | 'Pure Veg' | 'Vegan Friendly'>('ALL');
  const [bookingRest, setBookingRest] = useState<Restaurant | null>(null);
  const [bDate, setBDate] = useState(TOMORROW_STR);
  const [bTime, setBTime] = useState('19:00');
  const [partySize, setPartySize] = useState(2);
  const [banner, setBanner] = useState<string | null>(null);

  const visible = ctx.restaurants.filter((r) =>
    dietFilter === 'ALL' ? true : r.dietary === dietFilter
  );

  const confirmReservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingRest) return;
    const res = ctx.createRestaurantBooking(bookingRest.id, bDate, bTime, partySize, true);
    setBanner(`${res.message} Ref: ${res.booking?.confirmationCode} (Synced to Calendar)`);
    setBookingRest(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Restaurants & Dining Reservations</h1>
          <p className="text-xs text-slate-500">Explore sample menus, filter dietary preferences, and create demo table reservations.</p>
        </div>
        <div className="flex items-center gap-2">
          <TrustBadge type="simulated" label="Demo Restaurant Reservations" />
        </div>
      </div>

      {banner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex justify-between">
          <span>{banner}</span>
          <button onClick={() => setBanner(null)} className="underline">Dismiss</button>
        </div>
      )}

      {/* Dietary Filters */}
      <div className="flex gap-2">
        {(['ALL', 'Pure Veg', 'Vegan Friendly'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setDietFilter(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
              dietFilter === f ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {f === 'ALL' ? 'All Restaurants' : f}
          </button>
        ))}
      </div>

      {/* Booking Modal */}
      {bookingRest && (
        <div className="fixed inset-0 bg-slate-950/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={confirmReservation} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Reserve Table at {bookingRest.name}</h3>
            <p className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
              Demo Reservation: Generates a simulated booking confirmation and adds the dinner to your BumbleB Calendar.
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
                <input type="date" value={bDate} onChange={(e) => setBDate(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Time</label>
                <select value={bTime} onChange={(e) => setBTime(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white">
                  {bookingRest.availableSlots.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Guests</label>
                <input type="number" min="1" max="12" value={partySize} onChange={(e) => setPartySize(Number(e.target.value))} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBookingRest(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold">Confirm Demo Table</button>
            </div>
          </form>
        </div>
      )}

      {/* Restaurant Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((r) => (
          <div key={r.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">{r.dietary}</span>
                <span className="text-xs font-bold text-amber-600">⭐ {r.rating} • {r.etaMinutes} min away</span>
              </div>
              <h3 className="font-bold text-slate-900 text-base mt-2">{r.name}</h3>
              <p className="text-xs text-slate-500">{r.cuisine} • {r.area} • ₹{r.avgCostForTwo} for two</p>

              <div className="mt-3 pt-3 border-t border-slate-100">
                <span className="text-[11px] font-semibold uppercase text-slate-400">Sample Menu Highlights</span>
                <div className="mt-1.5 space-y-1">
                  {r.popularDishes.map((d, i) => (
                    <div key={i} className="flex justify-between text-xs text-slate-700">
                      <span>{d.isVeg ? '🟢' : '🔴'} {d.name}</span>
                      <span className="font-medium">₹{d.price}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => setBookingRest(r)}
              className="mt-4 w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              Reserve Demo Table
            </button>
          </div>
        ))}
      </div>

      {/* Reservation History */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200">
        <h3 className="font-bold text-slate-900 text-sm mb-3">My Demo Reservations ({ctx.restaurantBookings.length})</h3>
        {ctx.restaurantBookings.length === 0 ? (
          <p className="text-xs text-slate-500">No reservations yet. Book a table above or ask Concierge!</p>
        ) : (
          <div className="space-y-2">
            {ctx.restaurantBookings.map((b) => (
              <div key={b.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900">{b.restaurantName}</span> • {b.date} at {b.time} ({b.partySize} guests)
                </div>
                <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 font-mono font-semibold">
                  {b.status} • {b.confirmationCode}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 14. TRAVEL MODULE (SEARCH, COMPARE, BOOKING WORKFLOW & TRIP HISTORY)
// ============================================================================

const TravelView: React.FC = () => {
  const ctx = useBumbleB();
  const [destFilter, setDestFilter] = useState('ALL');
  const [travelDate, setTravelDate] = useState('2026-12-15');
  const [bookedAlert, setBookedAlert] = useState<string | null>(null);

  const filtered = ctx.travelOptions.filter((t) =>
    destFilter === 'ALL' ? true : t.to.toLowerCase().includes(destFilter.toLowerCase())
  );

  const handleBook = (opt: TravelOption) => {
    const res = ctx.createTravelBooking(opt.id, travelDate);
    setBookedAlert(`${res.message} Added to Calendar & Expense Ledger.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Travel Discovery & Demo Booking</h1>
          <p className="text-xs text-slate-500">Compare Flights, Trains, and Express Buses with transparent simulated fares.</p>
        </div>
        <TrustBadge type="simulated" label="Simulated Travel Inventory" />
      </div>

      {bookedAlert && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex justify-between">
          <span>{bookedAlert}</span>
          <button onClick={() => setBookedAlert(null)} className="underline">Dismiss</button>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500">DESTINATION</label>
          <select value={destFilter} onChange={(e) => setDestFilter(e.target.value)} className="mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
            <option value="ALL">All Destinations (Hyderabad & Bengaluru)</option>
            <option value="Hyderabad">Hyderabad (HYD / SC)</option>
            <option value="Bengaluru">Bengaluru (BLR / SMVB)</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500">TRAVEL DATE</label>
          <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} className="mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((opt) => (
          <div key={opt.id} className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-xs font-bold">{opt.mode}</span>
                <span className="font-bold text-slate-900 text-sm">{opt.operator}</span>
              </div>
              <div className="text-xs text-slate-600 mt-1">
                {opt.from} ({opt.departureTime}) → {opt.to} ({opt.arrivalTime}) • Duration: <strong>{opt.durationMinutes} mins</strong>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-lg font-bold text-slate-900">₹{opt.price.toLocaleString()}</div>
                <div className="text-[11px] text-slate-500">{opt.seatsLeft} demo seats</div>
              </div>
              <button
                onClick={() => handleBook(opt)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                Book Demo Ticket
              </button>
            </div>
          </div>
        ))}
      </div>

      {ctx.travelBookings.length > 0 && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <h3 className="font-bold text-slate-900 text-sm mb-3">My Demo Trips ({ctx.travelBookings.length})</h3>
          <div className="space-y-2">
            {ctx.travelBookings.map((tb) => (
              <div key={tb.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between text-xs">
                <span><strong>{tb.operator}</strong>: {tb.from} → {tb.to} on {tb.date}</span>
                <span className="font-mono font-semibold text-sky-700">{tb.status} • {tb.pnr}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 15. HEALTH MODULE (DOCTOR DISCOVERY, SLOTS, DISCLAIMER & APPOINTMENTS)
// ============================================================================

const HealthView: React.FC = () => {
  const ctx = useBumbleB();
  const [specialty, setSpecialty] = useState('ALL');
  const [apptDate, setApptDate] = useState(TOMORROW_STR);
  const [reason, setReason] = useState('Routine Checkup');
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

  const visibleDocs = ctx.doctors.filter((d) =>
    specialty === 'ALL' ? true : d.specialty === specialty
  );

  const handleBookSlot = (doc: Doctor, slot: string) => {
    const res = ctx.createHealthAppointment(doc.id, apptDate, slot, reason);
    setAlertMsg(`${res.message} Synced to Calendar.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Health & Doctor Appointments</h1>
          <p className="text-xs text-slate-500">Demo clinic directory with automatic Calendar integration.</p>
        </div>
        <TrustBadge type="simulated" label="Demo Healthcare Directory (Not Medical Advice)" />
      </div>

      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
        <Info className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          <strong>Trust Notice:</strong> Doctor profiles, clinic slots, and appointment confirmations below are simulated demo records for workflow demonstration and do not constitute medical advice or real hospital bookings.
        </span>
      </div>

      {alertMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex justify-between">
          <span>{alertMsg}</span>
          <button onClick={() => setAlertMsg(null)} className="underline">Dismiss</button>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center gap-3">
        <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
          <option value="ALL">All Specialties</option>
          <option>General Physician</option>
          <option>Cardiologist</option>
          <option>Dentist</option>
          <option>Dermatologist</option>
        </select>
        <input type="date" value={apptDate} onChange={(e) => setApptDate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Visit reason"
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleDocs.map((doc) => (
          <div key={doc.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold">{doc.specialty}</span>
              <span className="text-xs font-bold text-slate-700">₹{doc.fee} Fee • ⭐ {doc.rating}</span>
            </div>
            <h3 className="font-bold text-slate-900 text-base mt-2">{doc.name}</h3>
            <p className="text-xs text-slate-500">{doc.clinic} • {doc.experienceYears} yrs experience</p>
            <div className="mt-4">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Select Slot for {apptDate}:</span>
              <div className="flex flex-wrap gap-2 mt-1.5">
                {doc.slots.map((slot) => (
                  <button
                    key={slot}
                    onClick={() => handleBookSlot(doc, slot)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-600 hover:text-white text-xs font-semibold text-slate-800 transition"
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {ctx.healthAppointments.length > 0 && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <h3 className="font-bold text-slate-900 text-sm mb-3">Scheduled Demo Appointments ({ctx.healthAppointments.length})</h3>
          <div className="space-y-2">
            {ctx.healthAppointments.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between text-xs">
                <span><strong>{a.doctorName}</strong> ({a.specialty}) — {a.date} at {a.slot}</span>
                <span className="font-semibold text-teal-700">{a.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 16. TRAFFIC & MOBILITY MODULE (SIMULATED ROUTES + TRANSIT COMPARISON)
// ============================================================================

const TrafficMobilityView: React.FC = () => {
  const [origin, setOrigin] = useState('MVP Colony, Visakhapatnam');
  const [destination, setDestination] = useState('Visakhapatnam Airport (VTZ)');
  const [selectedRide, setSelectedRide] = useState<string | null>(null);

  const routes = [
    { id: 'rt-1', name: 'NH-16 Coastal Highway', duration: '32 mins', distance: '18.4 km', delay: '+6 min moderate traffic', tag: 'Fastest' },
    { id: 'rt-2', name: 'NAD Junction City Bypass', duration: '41 mins', distance: '16.9 km', delay: '+14 min heavy congestion', tag: 'Shortest Distance' },
    { id: 'rt-3', name: 'Beach Road Scenic Corridor', duration: '44 mins', distance: '21.2 km', delay: '+3 min light traffic', tag: 'Low Stress' },
  ];

  const mobilityModes = [
    { id: 'mob-1', name: 'BumbleB Prime Sedan', eta: '32 mins', fare: 340, note: 'Door-to-door AC cab' },
    { id: 'mob-2', name: 'Auto Rickshaw', eta: '38 mins', fare: 220, note: 'Best for short hops' },
    { id: 'mob-3', name: 'Airport Express Shuttle', eta: '45 mins', fare: 120, note: 'Departs every 20 mins' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Traffic & Mobility Aggregator</h1>
          <p className="text-xs text-slate-500">Compare simulated route delays and local transportation alternatives.</p>
        </div>
        <TrustBadge type="simulated" label="Simulated Traffic & Fare Estimates" />
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Starting Point</label>
          <input value={origin} onChange={(e) => setOrigin(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Destination</label>
          <input value={destination} onChange={(e) => setDestination(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
      </div>

      {selectedRide && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex justify-between">
          <span>✅ Simulated ride request prepared for <strong>{selectedRide}</strong> from {origin} to {destination}.</span>
          <button onClick={() => setSelectedRide(null)} className="underline">Dismiss</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Navigation className="w-4 h-4 text-indigo-600" /> Simulated Route Alternatives
          </h3>
          {routes.map((r) => (
            <div key={r.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{r.name}</span>
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-semibold">{r.tag}</span>
              </div>
              <div className="text-xs text-slate-600 mt-1">
                ETA: <strong>{r.duration}</strong> ({r.distance}) • {r.delay}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Car className="w-4 h-4 text-amber-600" /> Mobility Options Comparison
          </h3>
          {mobilityModes.map((m) => (
            <div key={m.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900 text-sm">{m.name}</div>
                <div className="text-xs text-slate-500">{m.note} • ETA: {m.eta}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-slate-900 text-sm">~₹{m.fare}</span>
                <button
                  onClick={() => setSelectedRide(m.name)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  Select
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 17. NOTIFICATIONS & SETTINGS (SESSION API KEY + RESET DEMO DATA)
// ============================================================================

const NotificationsView: React.FC = () => {
  const ctx = useBumbleB();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Notifications & Activity Alerts</h1>
        <button onClick={ctx.markAllNotificationsRead} className="text-xs font-semibold text-amber-700 hover:underline">
          Mark all as read
        </button>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {ctx.notifications.map((n) => (
          <div key={n.id} className={`p-4 flex items-start justify-between gap-4 ${n.read ? 'opacity-75' : 'bg-amber-50/30'}`}>
            <div>
              <div className="font-bold text-sm text-slate-900">{n.title}</div>
              <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
            </div>
            <span className="text-[11px] text-slate-400 shrink-0">{n.timestamp}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const SettingsView: React.FC = () => {
  const ctx = useBumbleB();
  const [keyInput, setKeyInput] = useState(ctx.geminiApiKey);
  const [savedToast, setSavedToast] = useState(false);

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    ctx.setGeminiApiKey(keyInput.trim());
    ctx.setAiStatusMessage(null);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Settings & AI Mode Configuration</h1>
        <p className="text-xs text-slate-500">Manage Gemini AI credentials and persistent demo state.</p>
      </div>

      {/* Gemini API Key Config */}
      <form onSubmit={handleSaveKey} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-indigo-600" />
            <h2 className="font-bold text-slate-900 text-base">Gemini AI Mode (Optional)</h2>
          </div>
          <TrustBadge type={ctx.geminiApiKey ? 'ai_live' : 'demo_ai'} />
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          BumbleB works completely offline/without API keys in <strong>Smart Demo Mode</strong>. To enable live <code>gemini-2.5-flash</code> natural-language reasoning and tool calling, paste a Gemini API key below.
          <br />
          <strong className="text-slate-800">Security Guarantee:</strong> Your key is held strictly in React session memory and is never saved to <code>localStorage</code>.
        </p>
        <input
          type="password"
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          placeholder="AIzaSy..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
        />
        <div className="flex items-center gap-3">
          <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">
            Save to Session Memory
          </button>
          {ctx.geminiApiKey && (
            <button
              type="button"
              onClick={() => {
                setKeyInput('');
                ctx.setGeminiApiKey('');
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Disconnect Key
            </button>
          )}
          {savedToast && <span className="text-xs text-emerald-600 font-semibold">✓ Saved in session memory!</span>}
        </div>
      </form>

      {/* Reset Demo State */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3 shadow-sm">
        <h2 className="font-bold text-slate-900 text-base">Persistent Storage & Demo Reset</h2>
        <p className="text-xs text-slate-600">
          All transactions, bill payments, calendar events, and bookings persist across browser refreshes. Resetting restores the clean December 2026 baseline dataset.
        </p>
        <button
          onClick={ctx.resetDemoData}
          className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" /> Reset All Demo Data
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 18. MAIN SHELL & NAVIGATION LAYOUT
// ============================================================================

const BumbleBShell: React.FC = () => {
  const ctx = useBumbleB();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<string | undefined>(undefined);

  const unreadCount = ctx.notifications.filter((n) => !n.read).length;

  const navItems: { id: NavRoute; label: string; icon: any; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'concierge', label: 'AI Concierge', icon: Bot, badge: 'AI' },
    { id: 'aggregator', label: 'Service Aggregator', icon: Compass },
    { id: 'finance', label: 'Finance', icon: Wallet },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'restaurants', label: 'Restaurants', icon: Utensils },
    { id: 'travel', label: 'Travel', icon: Plane },
    { id: 'health', label: 'Health', icon: Stethoscope },
    { id: 'mobility', label: 'Traffic & Mobility', icon: Car },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount > 0 ? String(unreadCount) : undefined },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleLaunchPrompt = (prompt: string) => {
    setQueuedPrompt(prompt);
    ctx.setActiveRoute('concierge');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col lg:flex-row font-sans">
      {/* Mobile Header */}
      <div className="lg:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 font-black flex items-center justify-center">
            B
          </div>
          <span className="font-bold tracking-tight">BumbleB</span>
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-lg bg-slate-800">
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:flex lg:flex-col lg:w-64 bg-slate-900 text-slate-200 shrink-0 lg:sticky lg:top-0 lg:h-screen z-30`}
      >
        <div className="p-5 hidden lg:flex items-center gap-3 border-b border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 font-black text-lg flex items-center justify-center shadow">
            B
          </div>
          <div>
            <div className="font-bold text-white tracking-tight text-base">BumbleB</div>
            <div className="text-[11px] text-amber-400 font-medium">AI Life Assistant & Hub</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = ctx.activeRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  ctx.setActiveRoute(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      active ? 'bg-slate-950 text-amber-400' : 'bg-slate-800 text-amber-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
          <div className="flex items-center justify-between">
            <span>Mode:</span>
            <span className="text-amber-400 font-semibold">
              {ctx.geminiApiKey ? 'Gemini AI' : 'Smart Demo'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Storage:</span>
            <span className="text-emerald-400 font-semibold">Persistent Sync</span>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {ctx.activeRoute === 'dashboard' && <DashboardView onLaunchConciergePrompt={handleLaunchPrompt} />}
        {ctx.activeRoute === 'concierge' && (
          <ConciergeWorkspace
            initialPrompt={queuedPrompt}
            onClearInitialPrompt={() => setQueuedPrompt(undefined)}
          />
        )}
        {ctx.activeRoute === 'aggregator' && <AggregatorHubView />}
        {ctx.activeRoute === 'finance' && <FinanceView />}
        {ctx.activeRoute === 'payments' && <PaymentsView />}
        {ctx.activeRoute === 'calendar' && <CalendarView />}
        {ctx.activeRoute === 'restaurants' && <RestaurantsView />}
        {ctx.activeRoute === 'travel' && <TravelView />}
        {ctx.activeRoute === 'health' && <HealthView />}
        {ctx.activeRoute === 'mobility' && <TrafficMobilityView />}
        {ctx.activeRoute === 'notifications' && <NotificationsView />}
        {ctx.activeRoute === 'settings' && <SettingsView />}
      </main>
    </div>
  );
};

export default function App() {
  return (
    <BumbleBProvider>
      <BumbleBShell />
    </BumbleBProvider>
  );
}