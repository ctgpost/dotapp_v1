import { useState, useEffect, useCallback } from 'react';
import { openDB, IDBPDatabase } from 'idb';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const DB_NAME = 'tabligh-manager-offline';
const DB_VERSION = 1;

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

interface CachedData {
  key: string;
  data: any;
  timestamp: number;
}

let db: IDBPDatabase | null = null;

async function initDB() {
  if (db) return db;
  
  db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(database) {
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

  return {
    cacheData,
    getCachedData,
    cacheMessages,
    getCachedMessages,
  };
}
