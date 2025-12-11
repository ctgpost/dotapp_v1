// Push Notification Utility
export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!("Notification" in window)) {
    console.log("This browser does not support notifications");
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  }

  return false;
};

export const showPushNotification = (title: string, options?: NotificationOptions) => {
  if (Notification.permission === "granted") {
    // Check if the document is hidden (browser minimized or tab not focused)
    if (document.hidden) {
      const notification = new Notification(title, {
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        tag: "tabligh-notification",
        ...options,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      // Auto close after 5 seconds
      setTimeout(() => {
        notification.close();
      }, 5000);
    }
  }
};

export const checkNotificationSupport = (): boolean => {
  return "Notification" in window;
};
