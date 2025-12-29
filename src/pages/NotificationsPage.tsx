import { useNotifications, useMarkAllNotificationsRead, useMarkNotificationRead } from '@/hooks/useNotifications';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Bell, Check } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

export default function NotificationsPage() {
  const { data: notifications, isLoading } = useNotifications();
  const markAllRead = useMarkAllNotificationsRead();
  const markRead = useMarkNotificationRead();

  const unreadCount = notifications?.filter(n => !n.is_read).length || 0;

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-muted-foreground">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" onClick={() => markAllRead.mutate()}>
            <Check className="w-4 h-4 mr-2" />
            Mark all read
          </Button>
        )}
      </div>

      <div className="space-y-2">
        {isLoading ? (
          <div className="text-muted-foreground">Loading...</div>
        ) : notifications?.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-8 text-center text-muted-foreground">
              <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
              No notifications yet
            </CardContent>
          </Card>
        ) : (
          notifications?.map(notification => (
            <Card 
              key={notification.id} 
              className={cn(
                "bg-card border-border/50 cursor-pointer transition-colors",
                !notification.is_read && "border-primary/30 bg-primary/5"
              )}
              onClick={() => !notification.is_read && markRead.mutate(notification.id)}
            >
              <CardContent className="flex items-start gap-3 py-4">
                <Bell className={cn("w-5 h-5 mt-0.5", !notification.is_read ? "text-primary" : "text-muted-foreground")} />
                <div className="flex-1">
                  <p className={cn("text-sm", !notification.is_read && "font-medium")}>{notification.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
