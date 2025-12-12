import { useCallback } from 'react';
import { useOffline } from './use-offline';
import { supabase } from '@/integrations/supabase/client';

// Cache keys for different data types
export const CACHE_KEYS = {
  PROFILE: (userId: string) => `profile-${userId}`,
  CONTACTS: (userId: string) => `contacts-${userId}`,
  UNIT: (unitId: string) => `unit-${unitId}`,
  SUB_UNITS: (unitId: string) => `sub-units-${unitId}`,
  PUBLIC_STATS: (unitId: string) => `public-stats-${unitId}`,
  ACTIVITIES: (unitId: string) => `activities-${unitId}`,
  MASHWARA: (unitId: string) => `mashwara-${unitId}`,
  NOTIFICATIONS: (userId: string) => `notifications-${userId}`,
  DIRECTIVES: (userId: string) => `directives-${userId}`,
  TAKAZA_LIST: () => `takaza-list`,
  BAYAN_RECORDINGS: () => `bayan-recordings`,
  CURRENT_JAMAATS: () => `current-jamaats`,
  GLOBAL_STATS: () => `global-stats`,
  UPCOMING_EVENTS: () => `upcoming-events`,
  UNIT_MEMBERS: (unitId: string) => `unit-members-${unitId}`,
  NIYAT_SUBMISSIONS: (unitId: string) => `niyat-submissions-${unitId}`,
  ALL_NIYAT: () => `all-niyat`,
  USER_ROLES: (userId: string) => `user-roles-${userId}`,
};

export function useOfflineData() {
  const { fetchWithCache, cacheData, getCachedData, isOnline, offlineInsert, offlineUpdate } = useOffline();

  // Fetch profile with cache
  const fetchProfile = useCallback(async (userId: string) => {
    return fetchWithCache(
      CACHE_KEYS.PROFILE(userId),
      async () => {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle();
        return data;
      }
    );
  }, [fetchWithCache]);

  // Fetch contacts with cache
  const fetchContacts = useCallback(async (userId: string) => {
    return fetchWithCache(
      CACHE_KEYS.CONTACTS(userId),
      async () => {
        const { data } = await supabase
          .from('contacts')
          .select('*')
          .eq('owner_user_id', userId)
          .order('contact_name');
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch unit with cache
  const fetchUnit = useCallback(async (unitId: string) => {
    return fetchWithCache(
      CACHE_KEYS.UNIT(unitId),
      async () => {
        const { data } = await supabase
          .from('units')
          .select('*')
          .eq('id', unitId)
          .maybeSingle();
        return data;
      }
    );
  }, [fetchWithCache]);

  // Fetch sub-units with cache
  const fetchSubUnits = useCallback(async (parentId: string) => {
    return fetchWithCache(
      CACHE_KEYS.SUB_UNITS(parentId),
      async () => {
        const { data } = await supabase
          .from('units')
          .select('*')
          .eq('parent_id', parentId)
          .order('display_order');
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch public stats with cache
  const fetchPublicStats = useCallback(async (unitId: string) => {
    return fetchWithCache(
      CACHE_KEYS.PUBLIC_STATS(unitId),
      async () => {
        const { data } = await supabase
          .from('public_stats')
          .select('*')
          .eq('unit_id', unitId)
          .order('report_month', { ascending: false });
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch activities with cache
  const fetchActivities = useCallback(async (unitId: string) => {
    return fetchWithCache(
      CACHE_KEYS.ACTIVITIES(unitId),
      async () => {
        const { data } = await supabase
          .from('activities_report')
          .select('*')
          .eq('unit_id', unitId)
          .order('report_date', { ascending: false });
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch mashwara with cache
  const fetchMashwara = useCallback(async (unitId: string) => {
    return fetchWithCache(
      CACHE_KEYS.MASHWARA(unitId),
      async () => {
        const { data } = await supabase
          .from('internal_mashwara')
          .select('*')
          .eq('unit_id', unitId)
          .order('mashwara_date', { ascending: false });
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch notifications with cache
  const fetchNotifications = useCallback(async (userId: string) => {
    return fetchWithCache(
      CACHE_KEYS.NOTIFICATIONS(userId),
      async () => {
        const { data } = await supabase
          .from('notifications')
          .select('*')
          .eq('recipient_user_id', userId)
          .order('created_at', { ascending: false })
          .limit(50);
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch directives with cache
  const fetchDirectives = useCallback(async (userId: string) => {
    return fetchWithCache(
      CACHE_KEYS.DIRECTIVES(userId),
      async () => {
        const { data } = await supabase
          .from('admin_directives')
          .select('*')
          .eq('target_user_id', userId)
          .order('created_at', { ascending: false });
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch takaza list with cache
  const fetchTakazaList = useCallback(async () => {
    return fetchWithCache(
      CACHE_KEYS.TAKAZA_LIST(),
      async () => {
        const { data } = await supabase
          .from('takaza_list')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false });
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch bayan recordings with cache
  const fetchBayanRecordings = useCallback(async () => {
    return fetchWithCache(
      CACHE_KEYS.BAYAN_RECORDINGS(),
      async () => {
        const { data } = await supabase
          .from('bayan_recordings')
          .select('*')
          .order('recording_date', { ascending: false })
          .limit(10);
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch current jamaats with cache
  const fetchCurrentJamaats = useCallback(async () => {
    return fetchWithCache(
      CACHE_KEYS.CURRENT_JAMAATS(),
      async () => {
        const { data } = await supabase
          .from('current_jamaats')
          .select('*')
          .eq('status', 'active')
          .order('start_date', { ascending: false });
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch global stats with cache
  const fetchGlobalStats = useCallback(async () => {
    return fetchWithCache(
      CACHE_KEYS.GLOBAL_STATS(),
      async () => {
        const { data } = await supabase
          .from('global_category_stats')
          .select('*')
          .eq('region', 'global');
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch upcoming events with cache
  const fetchUpcomingEvents = useCallback(async () => {
    const today = new Date().toISOString().split('T')[0];
    return fetchWithCache(
      CACHE_KEYS.UPCOMING_EVENTS(),
      async () => {
        const { data } = await supabase
          .from('upcoming_events')
          .select('*')
          .gte('event_date', today)
          .order('event_date', { ascending: true })
          .limit(10);
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch unit members with cache
  const fetchUnitMembers = useCallback(async (unitId: string) => {
    return fetchWithCache(
      CACHE_KEYS.UNIT_MEMBERS(unitId),
      async () => {
        const { data: roles } = await supabase
          .from('user_roles')
          .select('user_id')
          .eq('unit_id', unitId);

        if (!roles?.length) return [];

        const userIds = roles.map(r => r.user_id);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, full_name, phone')
          .in('user_id', userIds);

        return profiles || [];
      }
    );
  }, [fetchWithCache]);

  // Fetch niyat submissions with cache
  const fetchNiyatSubmissions = useCallback(async (unitId: string) => {
    return fetchWithCache(
      CACHE_KEYS.NIYAT_SUBMISSIONS(unitId),
      async () => {
        const { data } = await supabase
          .from('jamaat_niyat')
          .select('*')
          .eq('unit_id', unitId)
          .order('created_at', { ascending: false });
        return data || [];
      }
    );
  }, [fetchWithCache]);

  // Save public stats (offline-aware)
  const savePublicStats = useCallback(async (data: any) => {
    return offlineInsert('public_stats', data);
  }, [offlineInsert]);

  // Save activities (offline-aware)
  const saveActivities = useCallback(async (data: any) => {
    return offlineInsert('activities_report', data);
  }, [offlineInsert]);

  // Save mashwara (offline-aware)
  const saveMashwara = useCallback(async (data: any) => {
    return offlineInsert('internal_mashwara', data);
  }, [offlineInsert]);

  // Save niyat (offline-aware)
  const saveNiyat = useCallback(async (data: any) => {
    return offlineInsert('jamaat_niyat', data);
  }, [offlineInsert]);

  // Update niyat status (offline-aware)
  const updateNiyatStatus = useCallback(async (id: string, status: string) => {
    return offlineUpdate('jamaat_niyat', id, { status, updated_at: new Date().toISOString() });
  }, [offlineUpdate]);

  return {
    isOnline,
    // Fetch functions
    fetchProfile,
    fetchContacts,
    fetchUnit,
    fetchSubUnits,
    fetchPublicStats,
    fetchActivities,
    fetchMashwara,
    fetchNotifications,
    fetchDirectives,
    fetchTakazaList,
    fetchBayanRecordings,
    fetchCurrentJamaats,
    fetchGlobalStats,
    fetchUpcomingEvents,
    fetchUnitMembers,
    fetchNiyatSubmissions,
    // Save functions
    savePublicStats,
    saveActivities,
    saveMashwara,
    saveNiyat,
    updateNiyatStatus,
    // Direct cache access
    cacheData,
    getCachedData,
  };
}
