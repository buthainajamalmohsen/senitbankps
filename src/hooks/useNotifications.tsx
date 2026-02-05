 import { useState, useEffect, useRef, useCallback } from "react";
 import { supabase } from "@/integrations/supabase/client";
 import { useAuth } from "@/hooks/useAuth";
 
 export interface Notification {
   id: string;
   user_id: string;
   type: "urgent" | "message" | "success";
   title: string;
   message: string;
   is_read: boolean;
   created_at: string;
 }
 
 // Notification sound as base64 (short beep sound)
 const NOTIFICATION_SOUND = "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleR8DS5LN6r9uOhFVmMrbwo5tW5GxzKlrPBxQlt7nyYlZQ32hvL+Jc4KWq6eQe2BCQ+bNy8aGYD5ymcnOq3M6HECh4Oi5eDgPSZfW8LdxKQU5lNr/tWIRADyQz++6bScDPpLT/b5tNQ1FkMrxt2wzEUaLxPLAdTYMRInD88V6OQxDhcD3yH4+DUF+vfrMg0IORXu3+dCISQlFebb/04xQCT9wsPHYlFgJO2ms8t6fYQk3YaHv5ahuCjNdnO7rq3cINlmX7PGxggYwVpPs9LeIBzBTj+r4u44FLk+L5/vAkwMrSYbk/ceZASdGguL/y50AJUOAfP/OpwAnQn99+s2rBCU/d3b6z7IIIThwc/nSwAgfL2hy+dbACB8wcnb/2cIHHy1mbvzexAkcK15r/d3HDxspWGj+48oMGClUYv/myg8ZJ09e/+zNERknS1v/8NEUFyNKW//10BQXHklY//XQFQ==";
 
 export function useNotifications() {
   const { user } = useAuth();
   const [notifications, setNotifications] = useState<Notification[]>([]);
   const [loading, setLoading] = useState(true);
   const [unreadCount, setUnreadCount] = useState(0);
   const audioRef = useRef<HTMLAudioElement | null>(null);
   const previousCountRef = useRef<number>(0);
 
   // Initialize audio element
   useEffect(() => {
     audioRef.current = new Audio(NOTIFICATION_SOUND);
     audioRef.current.volume = 0.5;
   }, []);
 
   // Play notification sound
   const playNotificationSound = useCallback(() => {
     if (audioRef.current) {
       audioRef.current.currentTime = 0;
       audioRef.current.play().catch(console.error);
     }
   }, []);
 
   // Fetch notifications
   const fetchNotifications = useCallback(async () => {
     if (!user) return;
 
     try {
       const { data, error } = await supabase
         .from("notifications")
         .select("*")
         .eq("user_id", user.id)
         .order("created_at", { ascending: false })
         .limit(20);
 
       if (error) throw error;
 
       const typedData = (data || []) as Notification[];
       setNotifications(typedData);
       
       const newUnreadCount = typedData.filter((n) => !n.is_read).length;
       
       // Play sound if there are new notifications
       if (newUnreadCount > previousCountRef.current && previousCountRef.current > 0) {
         playNotificationSound();
       }
       
       previousCountRef.current = newUnreadCount;
       setUnreadCount(newUnreadCount);
     } catch (error) {
       console.error("Error fetching notifications:", error);
     } finally {
       setLoading(false);
     }
   }, [user, playNotificationSound]);
 
   // Subscribe to realtime notifications
   useEffect(() => {
     if (!user) return;
 
     fetchNotifications();
 
     const channel = supabase
       .channel("notifications-realtime")
       .on(
         "postgres_changes",
         {
           event: "INSERT",
           schema: "public",
           table: "notifications",
           filter: `user_id=eq.${user.id}`,
         },
         (payload) => {
           const newNotification = payload.new as Notification;
           setNotifications((prev) => [newNotification, ...prev]);
           setUnreadCount((prev) => prev + 1);
           playNotificationSound();
         }
       )
       .on(
         "postgres_changes",
         {
           event: "UPDATE",
           schema: "public",
           table: "notifications",
           filter: `user_id=eq.${user.id}`,
         },
         (payload) => {
           const updatedNotification = payload.new as Notification;
           setNotifications((prev) =>
             prev.map((n) =>
               n.id === updatedNotification.id ? updatedNotification : n
             )
           );
           // Recalculate unread count
           setNotifications((prev) => {
             const count = prev.filter((n) => !n.is_read).length;
             setUnreadCount(count);
             return prev;
           });
         }
       )
       .on(
         "postgres_changes",
         {
           event: "DELETE",
           schema: "public",
           table: "notifications",
           filter: `user_id=eq.${user.id}`,
         },
         (payload) => {
           const deletedId = (payload.old as { id: string }).id;
           setNotifications((prev) => prev.filter((n) => n.id !== deletedId));
         }
       )
       .subscribe();
 
     return () => {
       supabase.removeChannel(channel);
     };
   }, [user, fetchNotifications, playNotificationSound]);
 
   // Mark notification as read
   const markAsRead = async (notificationId: string) => {
     try {
       const { error } = await supabase
         .from("notifications")
         .update({ is_read: true })
         .eq("id", notificationId);
 
       if (error) throw error;
     } catch (error) {
       console.error("Error marking notification as read:", error);
     }
   };
 
   // Mark all notifications as read
   const markAllAsRead = async () => {
     if (!user) return;
 
     try {
       const { error } = await supabase
         .from("notifications")
         .update({ is_read: true })
         .eq("user_id", user.id)
         .eq("is_read", false);
 
       if (error) throw error;
 
       setNotifications((prev) =>
         prev.map((n) => ({ ...n, is_read: true }))
       );
       setUnreadCount(0);
     } catch (error) {
       console.error("Error marking all notifications as read:", error);
     }
   };
 
   // Delete notification
   const deleteNotification = async (notificationId: string) => {
     try {
       const { error } = await supabase
         .from("notifications")
         .delete()
         .eq("id", notificationId);
 
       if (error) throw error;
     } catch (error) {
       console.error("Error deleting notification:", error);
     }
   };
 
   return {
     notifications,
     loading,
     unreadCount,
     markAsRead,
     markAllAsRead,
     deleteNotification,
     refetch: fetchNotifications,
   };
 }