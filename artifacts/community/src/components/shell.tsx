import { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from './auth-provider';
import { useSettings } from './settings-provider';
import { useListNotifications, getListNotificationsQueryKey } from '@workspace/api-client-react';
import { Bell, Home, Settings, User, LogOut, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { logout as apiLogout } from '@workspace/api-client-react';

export function Shell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { settings } = useSettings();

  const notifQueryKey = getListNotificationsQueryKey({ unreadOnly: true });
  const { data: notifications } = useListNotifications(
    { unreadOnly: true },
    { query: { queryKey: notifQueryKey, enabled: !!user, refetchInterval: 30000 } },
  );

  const unreadCount = Array.isArray(notifications) ? notifications.filter(n => !n.isRead).length : 0;

  const handleLogout = async () => {
    try {
      await apiLogout();
    } finally {
      logout();
      setLocation('/login');
    }
  };

  if (!user) {
    return <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">{children}</div>;
  }

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col md:flex-row relative">
      {/* Sidebar for Desktop / Top/Bottom Nav for Mobile */}
      <aside className="w-full md:w-64 border-r border-border/40 bg-card/30 backdrop-blur-xl md:min-h-[100dvh] sticky top-0 z-40 flex flex-col md:fixed">
        <div className="p-6 hidden md:block">
          <Link href="/" className="flex items-center gap-3 group">
            {settings?.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="w-8 h-8 rounded-md" />
            ) : (
              <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(139,92,246,0.5)] group-hover:shadow-[0_0_25px_rgba(139,92,246,0.8)] transition-all">
                C
              </div>
            )}
            <span className="font-heading font-bold text-xl tracking-tight text-white group-hover:text-primary transition-colors">
              {settings?.siteName || 'CommunityHub'}
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-4 py-2 flex md:flex-col gap-2 overflow-x-auto md:overflow-visible">
          <NavButton href="/" icon={Home} label="Feed" currentPath={location} />
          <NavButton 
            href="/notifications" 
            icon={Bell} 
            label="Notifications" 
            currentPath={location}
            badge={unreadCount > 0 ? unreadCount : undefined}
          />
          <NavButton href={`/profile/${user.id}`} icon={User} label="Profile" currentPath={location} />
          {user.role === 'owner' && (
            <>
              <div className="h-px w-full bg-border/50 my-2 hidden md:block" />
              <NavButton href="/admin" icon={ShieldAlert} label="Admin" currentPath={location} />
              <NavButton href="/admin/customize" icon={Settings} label="Customize" currentPath={location} />
            </>
          )}
        </nav>

        <div className="p-4 mt-auto hidden md:block">
          <div className="bg-card/50 border border-border/50 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Avatar className="ring-2 ring-primary/20">
                <AvatarImage src={user.avatarUrl || ''} />
                <AvatarFallback className="bg-secondary text-secondary-foreground">
                  {user.username.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.username}</p>
                <p className="text-xs text-muted-foreground truncate">{user.role}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" className="w-full justify-start text-muted-foreground hover:text-white" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col md:ml-64 relative min-w-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--tw-gradient-stops))] from-primary/5 via-background to-background pointer-events-none" />
        <div className="relative z-10 flex-1 flex flex-col">
          {children}
        </div>
      </main>
    </div>
  );
}

function NavButton({ href, icon: Icon, label, currentPath, badge }: { href: string, icon: any, label: string, currentPath: string, badge?: number }) {
  const isActive = currentPath === href || (href !== '/' && currentPath.startsWith(href));
  
  return (
    <Link href={href} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative ${isActive ? 'text-white' : 'text-muted-foreground hover:text-white hover:bg-secondary/50'}`}>
      {isActive && (
        <div className="absolute inset-0 bg-primary/10 rounded-lg border border-primary/20" />
      )}
      <Icon className={`w-5 h-5 relative z-10 ${isActive ? 'text-primary' : 'group-hover:text-primary transition-colors'}`} />
      <span className="font-medium relative z-10 hidden md:block">{label}</span>
      {badge !== undefined && (
        <Badge variant="default" className="ml-auto relative z-10 bg-accent text-accent-foreground px-1.5 min-w-[20px] justify-center hidden md:flex">
          {badge}
        </Badge>
      )}
    </Link>
  );
}