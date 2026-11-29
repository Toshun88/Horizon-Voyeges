import { create } from 'zustand';
import { useBookingStore } from './bookingStore';

export interface UserProfile {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  role: 'CUSTOMER' | 'STAFF' | 'AGENT' | 'ADMIN' | 'USER';
  emailVerified?: boolean;
  phoneVerified?: boolean;
  totpEnabled?: boolean;
  preferredLanguage?: string;
  preferredCurrency?: string;
  loyaltyPoints?: number;
  referralCode?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  nationality?: string | null;
  address?: string | null;
  primaryTraveler?: any | null;
}

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  hasHydrated: boolean;
  unlinkedGuestBookingsCount: number;
  wishlist: string[];
  inactivityWarning: boolean;
  initializeUser: (user: UserProfile | null, unlinkedCount?: number) => void;
  login: (user: UserProfile, unlinkedCount?: number, broadcast?: boolean) => void;
  logout: (broadcast?: boolean) => Promise<void>;
  hydrateSession: () => Promise<void>;
  setUnlinkedGuestBookingsCount: (count: number) => void;
  toggleWishlist: (id: string) => void;
  isInWishlist: (id: string) => boolean;
  dismissInactivityWarning: () => void;
  resetInactivityTimer: () => void;
}

// Cross-tab broadcast channel setup
let authChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    authChannel = new BroadcastChannel('hv_auth_sync');
  } catch {
    authChannel = null;
  }
}

// Inactivity timer constants (30 minutes total, 2 minute warning at 28m)
const WARNING_TIMEOUT_MS = 28 * 60 * 1000;
const LOGOUT_TIMEOUT_MS = 30 * 60 * 1000;

let warningTimerId: any = null;
let logoutTimerId: any = null;

function clearInactivityTimers() {
  if (warningTimerId) clearTimeout(warningTimerId);
  if (logoutTimerId) clearTimeout(logoutTimerId);
  warningTimerId = null;
  logoutTimerId = null;
}

function broadcastAuthEvent(data: { type: 'LOGIN' | 'LOGOUT'; user?: any; unlinkedCount?: number }) {
  try {
    if (authChannel) {
      authChannel.postMessage(data);
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('hv_auth_event', JSON.stringify({ ...data, ts: Date.now() }));
    }
  } catch {
    // ignore cross-origin or storage disabled errors
  }
}

export const useAuthStore = create<AuthState>((set, get) => {
  // Inactivity watchdog scheduler
  const scheduleInactivityWatchdog = () => {
    if (typeof window === 'undefined') return;
    clearInactivityTimers();

    if (!get().isAuthenticated) return;

    warningTimerId = setTimeout(() => {
      set({ inactivityWarning: true });
    }, WARNING_TIMEOUT_MS);

    logoutTimerId = setTimeout(async () => {
      await get().logout(true);
      if (typeof window !== 'undefined') {
        window.location.href = '/login?notice=inactivity_timeout';
      }
    }, LOGOUT_TIMEOUT_MS);
  };

  // Setup cross-tab sync listeners once in client window
  if (typeof window !== 'undefined') {
    const handleRemoteAuth = (eventData: any) => {
      if (!eventData) return;
      if (eventData.type === 'LOGOUT') {
        clearInactivityTimers();
        useBookingStore.getState().resetBooking();
        set({ user: null, isAuthenticated: false, unlinkedGuestBookingsCount: 0, inactivityWarning: false });
        
        // If current window is on a protected route, redirect to login
        const path = window.location.pathname;
        if (path.startsWith('/account') || path.startsWith('/admin') || path.startsWith('/counter') || path.startsWith('/booking')) {
          window.location.href = '/login?notice=logged_out_other_tab';
        }
      } else if (eventData.type === 'LOGIN' && eventData.user) {
        set({
          user: eventData.user,
          isAuthenticated: true,
          unlinkedGuestBookingsCount: eventData.unlinkedCount || 0,
          inactivityWarning: false,
        });
        scheduleInactivityWatchdog();
      }
    };

    if (authChannel) {
      authChannel.onmessage = (msg) => handleRemoteAuth(msg.data);
    }

    window.addEventListener('storage', (e) => {
      if (e.key === 'hv_auth_event' && e.newValue) {
        try {
          handleRemoteAuth(JSON.parse(e.newValue));
        } catch {}
      }
    });

    // Activity tracking listeners for inactivity watchdog (throttled to avoid per-scroll main-thread overhead)
    let lastActivityReset = 0;
    const ACTIVITY_THROTTLE_MS = 15_000;
    const registerActivity = () => {
      if (!get().isAuthenticated) return;
      const now = Date.now();
      if (get().inactivityWarning) {
        set({ inactivityWarning: false });
        lastActivityReset = now;
        scheduleInactivityWatchdog();
        return;
      }
      if (now - lastActivityReset >= ACTIVITY_THROTTLE_MS) {
        lastActivityReset = now;
        scheduleInactivityWatchdog();
      }
    };

    ['mousedown', 'keydown', 'touchstart', 'scroll'].forEach((evt) => {
      window.addEventListener(evt, registerActivity, { passive: true });
    });

    // bfcache back-forward cache revalidation
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        get().hydrateSession();
      }
    });
  }

  return {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    hasHydrated: false,
    unlinkedGuestBookingsCount: 0,
    wishlist: ['sayeman-beach-resort', 'coxs-bazar-3d2n-romantic-beach-escapade'],
    inactivityWarning: false,

    initializeUser: (user, unlinkedCount = 0) => {
      set({
        user,
        isAuthenticated: !!user,
        unlinkedGuestBookingsCount: unlinkedCount,
        isLoading: false,
        hasHydrated: !user,
      });
      if (user) {
        scheduleInactivityWatchdog();
      }
    },

    login: (user, unlinkedCount = 0, broadcast = true) => {
      set({
        user,
        isAuthenticated: true,
        unlinkedGuestBookingsCount: unlinkedCount,
        inactivityWarning: false,
        hasHydrated: !!user?.primaryTraveler,
      });
      scheduleInactivityWatchdog();
      if (broadcast) {
        broadcastAuthEvent({ type: 'LOGIN', user, unlinkedCount });
      }
    },

    logout: async (broadcast = true) => {
      clearInactivityTimers();
      try {
        await fetch('/api/auth/logout', { method: 'POST' });
      } catch {
        // ignore network error
      }
      useBookingStore.getState().resetBooking();
      set({ user: null, isAuthenticated: false, hasHydrated: true, unlinkedGuestBookingsCount: 0, inactivityWarning: false });

      if (broadcast) {
        broadcastAuthEvent({ type: 'LOGOUT' });
      }
    },

    hydrateSession: async () => {
      set({ isLoading: true, hasHydrated: true });
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        const data = await res.json();
        if (data.authenticated && data.user) {
          set({
            user: data.user,
            isAuthenticated: true,
            unlinkedGuestBookingsCount: data.unlinkedGuestBookingsCount || 0,
            isLoading: false,
            hasHydrated: true,
          });
          scheduleInactivityWatchdog();
        } else {
          set({ user: null, isAuthenticated: false, isLoading: false, hasHydrated: true, inactivityWarning: false });
          clearInactivityTimers();
        }
      } catch {
        set({ isLoading: false });
      }
    },

    setUnlinkedGuestBookingsCount: (count) => set({ unlinkedGuestBookingsCount: count }),

    dismissInactivityWarning: () => {
      set({ inactivityWarning: false });
      scheduleInactivityWatchdog();
    },

    resetInactivityTimer: () => {
      scheduleInactivityWatchdog();
    },

    toggleWishlist: (id) =>
      set((state) => {
        const exists = state.wishlist.includes(id);
        const updated = exists
          ? state.wishlist.filter((item) => item !== id)
          : [...state.wishlist, id];

        if (state.isAuthenticated) {
          fetch('/api/account/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              wishlistAction: {
                type: exists ? 'REMOVE' : 'ADD',
                itemSlug: id,
                itemTitle: id,
              },
            }),
          }).catch(() => {});
        }

        return { wishlist: updated };
      }),

    isInWishlist: (id) => get().wishlist.includes(id),
  };
});
