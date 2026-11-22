
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useAppSelector, useAppDispatch } from '../../../redux/hooks';
import { setUnreadCount } from '../../../redux/slices/notificationSlice';
import useWebSocket from './useWebSocket';
import * as notificationService from '../services/notificationService';
import * as announcementService from '../services/announcementService';

// Safely read IDs from localStorage
const readIds = (key) => {
  try {
    if (typeof window === 'undefined') return [];

    const value = JSON.parse(localStorage.getItem(key) || '[]');

    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

// Extract array from either raw response or ApiResponse
const extractArray = (response) => {
  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.data?.data)) {
    return response.data.data;
  }

  return [];
};

const useNotifications = () => {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();

  // Separate notification history for each technician
  const technicianKey = user?.email || user?.id || 'unknown-technician';

  const seenStorageKey = `fixora_seen_${technicianKey}`;
  const hiddenStorageKey = `fixora_hidden_${technicianKey}`;

  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  // Initialize localStorage history immediately
  const [seenIds, setSeenIds] = useState(() =>
    readIds(seenStorageKey)
  );

  const [hiddenIds, setHiddenIds] = useState(() =>
    readIds(hiddenStorageKey)
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedNotification, setSelectedNotification] = useState(null);

  // Reset local history if the logged-in technician changes
  useEffect(() => {
    setSeenIds(readIds(seenStorageKey));
    setHiddenIds(readIds(hiddenStorageKey));
    setSelectedNotification(null);
  }, [seenStorageKey, hiddenStorageKey]);

  // Fetch notifications from backend
  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [notifRes, annRes] = await Promise.all([
        notificationService.getNotifications(),
        announcementService.getAnnouncements(),
      ]);

      const notificationData = extractArray(notifRes);
      const announcementData = extractArray(annRes);

      setNotifications(notificationData);
      setAnnouncements(announcementData);

      console.log(
        'Technician notifications loaded:',
        notificationData.length
      );

    } catch (err) {
      console.error('Fetch notifications error:', err);

      setError(
        err.response?.data?.message ||
        'Failed to load notifications. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial API call
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Add a new notification received through WebSocket
  const handleNewNotification = useCallback((newNotification) => {
    if (!newNotification?.id) return;

    // Ignore notifications hidden by this technician
    if (readIds(hiddenStorageKey).includes(newNotification.id)) {
      return;
    }

    setNotifications((prev) => {
      const exists = prev.some(
        (notification) => notification.id === newNotification.id
      );

      if (exists) return prev;

      return [newNotification, ...prev];
    });

    // Browser notification
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      new window.Notification(newNotification.title || 'New Job Available!', {
        body: newNotification.message || 'A new job is available.',
      });
    }
  }, [hiddenStorageKey]);

  // WebSocket connection
  useWebSocket(user?.id, handleNewNotification);

  // Request browser notification permission
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'default'
    ) {
      window.Notification.requestPermission().catch((err) => {
        console.warn('Notification permission request failed:', err);
      });
    }
  }, []);

  // Combine job notifications and admin announcements
  const combined = useMemo(() => {
    const personalNotifications = notifications
      .filter((n) => !hiddenIds.includes(n.id))
      .map((n) => ({
        ...n,
        type: 'PERSONAL',
        read: seenIds.includes(n.id),
      }));

    const adminAnnouncements = announcements.map((a) => ({
      ...a,
      type: 'ANNOUNCEMENT',
      read: true,
    }));

    return [...personalNotifications, ...adminAnnouncements].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );
  }, [notifications, announcements, seenIds, hiddenIds]);

  // Calculate unread count locally
  const unreadCount = useMemo(
    () => combined.filter((n) => !n.read).length,
    [combined]
  );

  // Update Redux notification badge
  useEffect(() => {
    dispatch(setUnreadCount(unreadCount));
  }, [unreadCount, dispatch]);

  // Filter notifications
  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'unread') {
      return combined.filter((n) => !n.read);
    }

    if (activeFilter === 'read') {
      return combined.filter((n) => n.read);
    }

    return combined;
  }, [combined, activeFilter]);

  // Mark one notification as read
  const markAsRead = (id) => {
    const target = combined.find((n) => n.id === id);

    if (!target || target.type === 'ANNOUNCEMENT') return;

    setSeenIds((prev) => {
      const updatedIds = [...new Set([...prev, id])];

      localStorage.setItem(
        seenStorageKey,
        JSON.stringify(updatedIds)
      );

      return updatedIds;
    });

    setSelectedNotification((prev) =>
      prev?.id === id ? { ...prev, read: true } : prev
    );
  };

  // Mark one notification as unread
  const markAsUnread = (id) => {
    const target = combined.find((n) => n.id === id);

    if (!target || target.type === 'ANNOUNCEMENT') return;

    setSeenIds((prev) => {
      const updatedIds = prev.filter((seenId) => seenId !== id);

      localStorage.setItem(
        seenStorageKey,
        JSON.stringify(updatedIds)
      );

      return updatedIds;
    });

    setSelectedNotification((prev) =>
      prev?.id === id ? { ...prev, read: false } : prev
    );
  };

  // Mark all personal notifications as read
  const markAllAsRead = () => {
    const personalIds = notifications
      .filter((n) => !hiddenIds.includes(n.id))
      .map((n) => n.id);

    setSeenIds((prev) => {
      const updatedIds = [
        ...new Set([...prev, ...personalIds]),
      ];

      localStorage.setItem(
        seenStorageKey,
        JSON.stringify(updatedIds)
      );

      return updatedIds;
    });

    setSelectedNotification((prev) =>
      prev && prev.type !== 'ANNOUNCEMENT'
        ? { ...prev, read: true }
        : prev
    );
  };

  // Hide one notification for this technician only
  const deleteNotification = (id) => {
    const target = combined.find((n) => n.id === id);

    if (!target || target.type === 'ANNOUNCEMENT') return;

    setHiddenIds((prev) => {
      const updatedIds = [...new Set([...prev, id])];

      localStorage.setItem(
        hiddenStorageKey,
        JSON.stringify(updatedIds)
      );

      return updatedIds;
    });

    if (selectedNotification?.id === id) {
      setSelectedNotification(null);
    }
  };

  // Hide all personal notifications for this technician only
  const clearAll = () => {
    const personalIds = notifications.map((n) => n.id);

    setHiddenIds((prev) => {
      const updatedIds = [
        ...new Set([...prev, ...personalIds]),
      ];

      localStorage.setItem(
        hiddenStorageKey,
        JSON.stringify(updatedIds)
      );

      return updatedIds;
    });

    setSelectedNotification(null);
  };

  return {
    notifications: combined,
    loading,
    error,
    activeFilter,
    setActiveFilter,
    selectedNotification,
    setSelectedNotification,
    unreadCount,
    filteredNotifications,
    fetchNotifications,
    markAsRead,
    markAsUnread,
    markAllAsRead,
    deleteNotification,
    clearAll,
  };
};

export default useNotifications;
