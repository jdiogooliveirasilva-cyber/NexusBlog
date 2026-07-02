import { useEffect } from 'react';
import { useListNotifications, useMarkAllNotificationsRead, useMarkNotificationRead, getListNotificationsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from '@/components/socket-provider';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';
import { Bell, Heart, MessageSquare, Link as LinkIcon, CheckCheck } from 'lucide-react';
import { Link } from 'wouter';

export default function Notifications() {
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const { data: notificationsData, isLoading } = useListNotifications({});
  const markAllRead = useMarkAllNotificationsRead();
  const markRead = useMarkNotificationRead();

  useEffect(() => {
    if (!socket) return;
    
    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
    };

    socket.on('notification:new', invalidate);
    return () => {
      socket.off('notification:new', invalidate);
    };
  }, [socket, queryClient]);

  const handleMarkAllRead = async () => {
    await markAllRead.mutateAsync();
    queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
  };

  const handleMarkRead = async (id: number) => {
    await markRead.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
  };

  // Hook returns Notification[] directly (not a page wrapper)
  const notifications = Array.isArray(notificationsData) ? notificationsData : [];
  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="flex-1 max-w-3xl w-full mx-auto p-4 md:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-heading font-bold text-white tracking-tight flex items-center gap-3">
            Notifications
            {unreadCount > 0 && (
              <span className="bg-primary text-primary-foreground text-sm py-0.5 px-2.5 rounded-full font-bold">
                {unreadCount} new
              </span>
            )}
          </h1>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={handleMarkAllRead} className="border-border/50 text-muted-foreground hover:text-white">
            <CheckCheck className="w-4 h-4 mr-2" />
            Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-card/30 rounded-xl border border-border/20 animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16 bg-card/20 rounded-2xl border border-border/10">
          <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-30" />
          <h3 className="text-lg font-medium text-white mb-1">You're all caught up!</h3>
          <p className="text-muted-foreground text-sm">No new notifications right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map(notif => (
            <NotificationItem key={notif.id} notif={notif} onRead={() => !notif.isRead && handleMarkRead(notif.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationItem({ notif, onRead }: { notif: any, onRead: () => void }) {
  const getIcon = () => {
    switch (notif.type) {
      case 'reaction': return <Heart className="w-5 h-5 text-accent" fill="currentColor" />;
      case 'comment': return <MessageSquare className="w-5 h-5 text-primary" fill="currentColor" />;
      default: return <Bell className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getTargetUrl = () => {
    if (notif.postId) return `/posts/${notif.postId}`;
    return '#';
  };

  return (
    <Link href={getTargetUrl()} onClick={onRead}>
      <Card className={`group cursor-pointer transition-all duration-200 border-l-4 ${notif.isRead ? 'bg-card/40 border-l-transparent border-t-border/30 border-r-border/30 border-b-border/30' : 'bg-card border-l-primary border-t-border/50 border-r-border/50 border-b-border/50 shadow-md'}`}>
        <div className="p-4 flex items-start gap-4">
          <div className="mt-1 bg-background/80 p-2 rounded-full ring-1 ring-border/50">
            {getIcon()}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Avatar className="w-6 h-6 border border-border">
                <AvatarImage src={notif.actor?.avatarUrl || ''} />
                <AvatarFallback className="text-[10px] bg-secondary">{notif.actor?.username.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="font-semibold text-white text-sm">{notif.actor?.username}</span>
              <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}</span>
            </div>
            <p className="text-sm text-gray-300 line-clamp-2">
              {notif.message}
            </p>
          </div>
          
          {!notif.isRead && (
            <div className="w-2 h-2 rounded-full bg-primary mt-3 shrink-0 shadow-[0_0_8px_hsl(var(--primary))]" />
          )}
        </div>
      </Card>
    </Link>
  );
}