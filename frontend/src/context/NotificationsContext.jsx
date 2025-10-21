import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';

// Create the notifications context
const NotificationsContext = createContext();

// Custom hook to use the notifications context
export const useNotifications = () => {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
};

export const NotificationsProvider = ({ children }) => {
  // Store notifications in local storage to persist them
  const [notifications, setNotifications] = useLocalStorage('notifications', []);
  const [unreadCount, setUnreadCount] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);
  
  // Load current user data
  useEffect(() => {
    try {
      const userData = localStorage.getItem('userData');
      if (userData) {
        setCurrentUser(JSON.parse(userData));
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  }, []);

  // Calculate unread count for current user whenever notifications change
  useEffect(() => {
    if (!currentUser) return;
    
    console.log('Calculating unread notifications for user:', currentUser.username);
    
    const count = notifications.filter(notification => {
      // Check if notification is unread
      const isUnread = !notification.read;
      
      // Check if notification is for current user
      const isForCurrentUser = 
        // Direct notification using username
        notification.forUser === currentUser.username ||
        // Group notification
        (notification.forUsers && notification.forUsers.includes(currentUser.username)) ||
        // Role-based notification
        (notification.forRoles && notification.forRoles.includes(currentUser.role)) ||
        // Public notification
        (!notification.forUser && !notification.forUsers && !notification.forRoles);
      
      return isUnread && isForCurrentUser;
    }).length;
    
    console.log('Unread notifications count:', count);
    setUnreadCount(count);
  }, [notifications, currentUser]);

  // Add a new notification
  const addNotification = (notification) => {
    try {
      console.log('Adding new notification:', notification);
      
      // Validate notification data
      if (!notification) {
        console.error('Invalid notification data');
        return;
      }

      // Create base notification object with required fields
      const baseNotification = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        read: false,
        type: notification.type || 'info',
        title: notification.title || '',
        message: notification.message || '',
        path: notification.path || '/',
        icon: notification.icon || 'Bell',
        color: notification.color || 'blue',
        ...notification
      };

      let newNotifications = [];

      // Handle single user notification (using username)
      if (notification.forUser) {
        console.log('Creating single user notification for:', notification.forUser);
        newNotifications.push({
          ...baseNotification,
          forUser: notification.forUser
        });
      }

      // Handle multiple users notification (using usernames)
      if (notification.forUsers && Array.isArray(notification.forUsers)) {
        console.log('Creating user-specific notifications for:', notification.forUsers);
        notification.forUsers.forEach(username => {
          if (username) {
            newNotifications.push({
              ...baseNotification,
              id: `${baseNotification.id}-user-${username}`,
              forUser: username
            });
          }
        });
      }

      // Handle role-based notifications
      if (notification.forRoles && Array.isArray(notification.forRoles)) {
        console.log('Creating role-based notifications for:', notification.forRoles);
        newNotifications.push({
          ...baseNotification,
          id: `${baseNotification.id}-roles`,
          forRoles: notification.forRoles
        });
      }

      // If no specific recipients, create public notification
      if (!notification.forUser && !notification.forUsers && !notification.forRoles) {
        console.log('Creating public notification');
        newNotifications.push(baseNotification);
      }

      // Add new notifications to the existing ones
      setNotifications(prev => {
        const updatedNotifications = [...newNotifications, ...prev];
        console.log('Updated notifications:', updatedNotifications);
        return updatedNotifications;
      });
      
      console.log('Successfully added notifications:', newNotifications);
    } catch (error) {
      console.error('Error adding notification:', error);
    }
  };

  // Mark a notification as read
  const markAsRead = (id) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, read: true } 
          : notification
      )
    );
  };

  // Mark all notifications as read
  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
  };

  // Remove a notification
  const removeNotification = (id) => {
    setNotifications(prev => 
      prev.filter(notification => notification.id !== id)
    );
  };

  // Clear all notifications
  const clearAllNotifications = () => {
    setNotifications([]);
  };

  // Format relative time
  const formatRelativeTime = (timestamp) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInSeconds = Math.floor((now - notificationTime) / 1000);
    
    if (diffInSeconds < 60) {
      return 'منذ لحظات';
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `منذ ${minutes} ${minutes === 1 ? 'دقيقة' : 'دقائق'}`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `منذ ${hours} ${hours === 1 ? 'ساعة' : 'ساعات'}`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return `منذ ${days} ${days === 1 ? 'يوم' : 'أيام'}`;
    }
  };

  // Navigate to notification page
  const navigateToNotificationPage = (notification) => {
    markAsRead(notification.id);
    return notification.path || getDefaultPathForNotificationType(notification.type);
  };

  // Get default path for notification type
  const getDefaultPathForNotificationType = (type) => {
    const pathMap = {
      'trip-added': '/trips',
      'trip-updated': '/trips',
      'trip-deleted': '/trips',
      'trip-completed': '/trips/completed',
      'trip-status-changed': '/trips',
      'attendance-check-in': '/attendance',
      'attendance-check-out': '/attendance',
      'deduction': '/deductions',
      'reward': '/deductions',
      'target': '/'
    };
    return pathMap[type] || '/';
  };

  // Notify target achievement
  const notifyTargetAchievement = (employeeName, percentage) => {
    let title, message, icon;
    
    if (percentage >= 100) {
      title = "🎉 مبروك! تم تحقيق التارجت بالكامل";
      message = `تهانينا! لقد حققت ${percentage}% من التارجت الشهري`;
      icon = "Award";
    } else if (percentage >= 80) {
      title = "👏 أداء متميز! اقتربت من تحقيق التارجت";
      message = `أحسنت! لقد حققت ${percentage}% من التارجت الشهري`;
      icon = "TrendingUp";
    } else if (percentage >= 50) {
      title = "💪 نصف الطريق! استمر في التقدم";
      message = `جيد! لقد حققت ${percentage}% من التارجت الشهري`;
      icon = "Target";
    }

    addNotification({
      type: 'target',
      title,
      message,
      icon,
      color: percentage >= 100 ? 'green' : percentage >= 80 ? 'blue' : 'amber',
      forUser: employeeName,
      path: '/'
    });
  };

  const value = {
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications,
    formatRelativeTime,
    navigateToNotificationPage,
    notifyTargetAchievement
  };

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
};
