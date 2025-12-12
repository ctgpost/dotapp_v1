import { useState, useEffect, useCallback } from 'react';
import { openDB, IDBPDatabase } from 'idb';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const DB_NAME = 'tabligh-manager-offline';
const DB_VERSION = 2;

export interface PendingMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  message_text: string;
  is_read: boolean;
  audio_url?: string | null;
  audio_duration?: number | null;
  file_url?: string | null;
  file_type?: string | null;
  file_name?: string | null;
  reply_to_id?: string | null;
  created_at: string;
  pending: boolean;
}

export interface PendingOperation {
  id: string;
  type: 'insert' | 'update' | 'delete';
  table: string;
  data: any;
  timestamp: number;
}

interface CachedData {
  key: string;
  data: any;
  timestamp: number;
}

let db: IDBPDatabase | null = null;

async function initDB() {
  if (db) return db;
  
  db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(database, oldVersion) {
      // Store for pending messages to be sent when online
      if (!database.objectStoreNames.contains('pending-messages')) {
        database.createObjectStore('pending-messages', { keyPath: 'id' });
      }
      
      // Store for cached messages (received)
      if (!database.objectStoreNames.contains('cached-messages')) {
        const store = database.createObjectStore('cached-messages', { keyPath: 'id' });
        store.createIndex('by-conversation', ['sender_id', 'receiver_id']);
      }
      
      // Store for cached data (contacts, profiles, etc.)
      if (!database.objectStoreNames.contains('cached-data')) {
        database.createObjectStore('cached-data', { keyPath: 'key' });
      }

      // Store for pending database operations (forms, updates, etc.)
      if (!database.objectStoreNames.contains('pending-operations')) {
        const opsStore = database.createObjectStore('pending-operations', { keyPath: 'id' });
        opsStore.createIndex('by-table', 'table');
        opsStore.createIndex('by-timestamp', 'timestamp');
      }
    },
  });
  
  return db;
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('অনলাইন হয়েছেন! ডেটা সিঙ্ক হচ্ছে...');
    };
    
    const handleOffline = () => {
      setIsOnline(false);
      toast.warning('অফলাইন মোডে আছেন');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function useOfflineMessages() {
  const isOnline = useOnlineStatus();

  // Save message to pending queue
  const savePendingMessage = useCallback(async (message: PendingMessage) => {
    const database = await initDB();
    await database.put('pending-messages', { ...message, pending: true });
  }, []);

  // Get all pending messages
  const getPendingMessages = useCallback(async (): Promise<PendingMessage[]> => {
    const database = await initDB();
    return await database.getAll('pending-messages');
  }, []);

  // Remove pending message after successful send
  const removePendingMessage = useCallback(async (id: string) => {
    const database = await initDB();
    await database.delete('pending-messages', id);
  }, []);

  // Sync pending messages when online
  const syncPendingMessages = useCallback(async () => {
    if (!isOnline) return;

    const pendingMessages = await getPendingMessages();
    if (pendingMessages.length === 0) return;

    let successCount = 0;
    
    for (const msg of pendingMessages) {
      try {
        const { error } = await supabase.from('messages').insert({
          sender_id: msg.sender_id,
          receiver_id: msg.receiver_id,
          message_text: msg.message_text,
          audio_url: msg.audio_url,
          audio_duration: msg.audio_duration,
          file_url: msg.file_url,
          file_type: msg.file_type,
          file_name: msg.file_name,
          reply_to_id: msg.reply_to_id,
        });

        if (!error) {
          await removePendingMessage(msg.id);
          successCount++;
        }
      } catch (error) {
        console.error('Error syncing message:', error);
      }
    }

    if (successCount > 0) {
      toast.success(`${successCount} টি পেন্ডিং মেসেজ সেন্ড হয়েছে`);
    }
  }, [isOnline, getPendingMessages, removePendingMessage]);

  // Auto-sync when coming online
  useEffect(() => {
    if (isOnline) {
      syncPendingMessages();
    }
  }, [isOnline, syncPendingMessages]);

  return {
    isOnline,
    savePendingMessage,
    getPendingMessages,
    removePendingMessage,
    syncPendingMessages,
  };
}

export function useOfflineCache() {
  const isOnline = useOnlineStatus();

  // Cache data locally
  const cacheData = useCallback(async (key: string, data: any) => {
    const database = await initDB();
    await database.put('cached-data', {
      key,
      data,
      timestamp: Date.now(),
    } as CachedData);
  }, []);

  // Get cached data
  const getCachedData = useCallback(async <T>(key: string): Promise<T | null> => {
    const database = await initDB();
    const cached = await database.get('cached-data', key);
    return cached?.data || null;
  }, []);

  // Cache messages for a conversation
  const cacheMessages = useCallback(async (messages: any[]) => {
    const database = await initDB();
    const tx = database.transaction('cached-messages', 'readwrite');
    for (const msg of messages) {
      await tx.store.put(msg);
    }
    await tx.done;
  }, []);

  // Get cached messages for a conversation
  const getCachedMessages = useCallback(async (userId: string, contactId: string): Promise<any[]> => {
    const database = await initDB();
    const allMessages = await database.getAll('cached-messages');
    return allMessages.filter(
      msg => 
        (msg.sender_id === userId && msg.receiver_id === contactId) ||
        (msg.sender_id === contactId && msg.receiver_id === userId)
    );
  }, []);

  // Fetch with cache fallback
  const fetchWithCache = useCallback(async <T>(
    cacheKey: string,
    fetchFn: () => Promise<T>,
    maxAge: number = 5 * 60 * 1000 // 5 minutes default
  ): Promise<{ data: T | null; fromCache: boolean }> => {
    const database = await initDB();
    const cached = await database.get('cached-data', cacheKey) as CachedData | undefined;

    // If online, try to fetch fresh data
    if (isOnline) {
      try {
        const freshData = await fetchFn();
        // Cache the fresh data
        await cacheData(cacheKey, freshData);
        return { data: freshData, fromCache: false };
      } catch (error) {
        console.error('Fetch error, falling back to cache:', error);
        // Fall back to cache on error
        if (cached && (Date.now() - cached.timestamp < maxAge * 10)) {
          return { data: cached.data, fromCache: true };
        }
        return { data: null, fromCache: false };
      }
    }

    // If offline, return cached data
    if (cached) {
      return { data: cached.data, fromCache: true };
    }

    return { data: null, fromCache: false };
  }, [isOnline, cacheData]);

  return {
    isOnline,
    cacheData,
    getCachedData,
    cacheMessages,
    getCachedMessages,
    fetchWithCache,
  };
}

export function useOfflineOperations() {
  const isOnline = useOnlineStatus();

  // Save pending operation
  const savePendingOperation = useCallback(async (
    type: 'insert' | 'update' | 'delete',
    table: string,
    data: any
  ): Promise<string> => {
    const database = await initDB();
    const id = `${table}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const operation: PendingOperation = {
      id,
      type,
      table,
      data,
      timestamp: Date.now(),
    };
    await database.put('pending-operations', operation);
    return id;
  }, []);

  // Get all pending operations
  const getPendingOperations = useCallback(async (): Promise<PendingOperation[]> => {
    const database = await initDB();
    return await database.getAll('pending-operations');
  }, []);

  // Get pending operations by table
  const getPendingOperationsByTable = useCallback(async (table: string): Promise<PendingOperation[]> => {
    const database = await initDB();
    const allOps = await database.getAll('pending-operations');
    return allOps.filter(op => op.table === table);
  }, []);

  // Remove pending operation
  const removePendingOperation = useCallback(async (id: string) => {
    const database = await initDB();
    await database.delete('pending-operations', id);
  }, []);

  // Sync all pending operations
  const syncPendingOperations = useCallback(async () => {
    if (!isOnline) return;

    const pendingOps = await getPendingOperations();
    if (pendingOps.length === 0) return;

    // Sort by timestamp to maintain order
    pendingOps.sort((a, b) => a.timestamp - b.timestamp);

    let successCount = 0;
    let errorCount = 0;

    for (const op of pendingOps) {
      try {
        let error: any = null;

        switch (op.type) {
          case 'insert':
            const insertResult = await supabase.from(op.table as any).insert(op.data as any);
            error = insertResult.error;
            break;
          case 'update':
            const { id, ...updateData } = op.data;
            const updateResult = await supabase.from(op.table as any).update(updateData as any).eq('id', id);
            error = updateResult.error;
            break;
          case 'delete':
            const deleteResult = await supabase.from(op.table as any).delete().eq('id', op.data.id);
            error = deleteResult.error;
            break;
        }

        if (!error) {
          await removePendingOperation(op.id);
          successCount++;
        } else {
          console.error(`Sync error for ${op.table}:`, error);
          errorCount++;
        }
      } catch (error) {
        console.error('Error syncing operation:', error);
        errorCount++;
      }
    }

    if (successCount > 0) {
      toast.success(`${successCount} টি পেন্ডিং আপডেট সিঙ্ক হয়েছে`);
    }
    if (errorCount > 0) {
      toast.error(`${errorCount} টি আপডেট সিঙ্ক করতে সমস্যা হয়েছে`);
    }
  }, [isOnline, getPendingOperations, removePendingOperation]);

  // Auto-sync when coming online
  useEffect(() => {
    if (isOnline) {
      syncPendingOperations();
    }
  }, [isOnline, syncPendingOperations]);

  // Offline-aware insert
  const offlineInsert = useCallback(async (
    table: string,
    data: any,
    options?: { showToast?: boolean }
  ): Promise<{ success: boolean; offline: boolean }> => {
    if (isOnline) {
      try {
        const { error } = await supabase.from(table as any).insert(data as any);
        if (error) throw error;
        return { success: true, offline: false };
      } catch (error) {
        console.error('Insert error:', error);
        // Save for later sync
        await savePendingOperation('insert', table, data);
        if (options?.showToast !== false) {
          toast.info('অফলাইন মোডে সেভ হয়েছে, অনলাইনে সিঙ্ক হবে');
        }
        return { success: true, offline: true };
      }
    } else {
      await savePendingOperation('insert', table, data);
      if (options?.showToast !== false) {
        toast.info('অফলাইন মোডে সেভ হয়েছে');
      }
      return { success: true, offline: true };
    }
  }, [isOnline, savePendingOperation]);

  // Offline-aware update
  const offlineUpdate = useCallback(async (
    table: string,
    id: string,
    data: any,
    options?: { showToast?: boolean }
  ): Promise<{ success: boolean; offline: boolean }> => {
    if (isOnline) {
      try {
        const { error } = await supabase.from(table as any).update(data as any).eq('id', id);
        if (error) throw error;
        return { success: true, offline: false };
      } catch (error) {
        console.error('Update error:', error);
        await savePendingOperation('update', table, { id, ...data });
        if (options?.showToast !== false) {
          toast.info('অফলাইন মোডে সেভ হয়েছে');
        }
        return { success: true, offline: true };
      }
    } else {
      await savePendingOperation('update', table, { id, ...data });
      if (options?.showToast !== false) {
        toast.info('অফলাইন মোডে সেভ হয়েছে');
      }
      return { success: true, offline: true };
    }
  }, [isOnline, savePendingOperation]);

  return {
    isOnline,
    savePendingOperation,
    getPendingOperations,
    getPendingOperationsByTable,
    removePendingOperation,
    syncPendingOperations,
    offlineInsert,
    offlineUpdate,
  };
}

// Combined hook for easy usage
export function useOffline() {
  const cache = useOfflineCache();
  const operations = useOfflineOperations();
  const messages = useOfflineMessages();

  return {
    isOnline: cache.isOnline,
    // Cache functions
    cacheData: cache.cacheData,
    getCachedData: cache.getCachedData,
    fetchWithCache: cache.fetchWithCache,
    cacheMessages: cache.cacheMessages,
    getCachedMessages: cache.getCachedMessages,
    // Operation functions
    offlineInsert: operations.offlineInsert,
    offlineUpdate: operations.offlineUpdate,
    getPendingOperations: operations.getPendingOperations,
    syncPendingOperations: operations.syncPendingOperations,
    // Message functions
    savePendingMessage: messages.savePendingMessage,
    getPendingMessages: messages.getPendingMessages,
    removePendingMessage: messages.removePendingMessage,
    syncPendingMessages: messages.syncPendingMessages,
  };
}
