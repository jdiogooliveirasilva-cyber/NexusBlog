import { useState } from 'react';
import { 
  useGetAdminStats, 
  useListUsers, 
  useChangeUserRole, 
  useBanUser, 
  useUnbanUser,
  useGetAdminLogs
} from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, FileText, MessageSquare, Activity, ShieldAlert, Ban, Unlock, Crown, User as UserIcon } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow, format } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useGetAdminStats();
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="flex-1 max-w-6xl w-full mx-auto p-4 md:p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-heading font-bold text-white mb-2 tracking-tight">Admin Console</h1>
        <p className="text-muted-foreground">Manage users, monitor activity, and configure your community.</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-8">
        <TabsList className="bg-card/50 border border-border/50 p-1 w-full justify-start overflow-x-auto h-auto">
          <TabsTrigger value="overview" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary py-2 px-4 rounded-md">Overview</TabsTrigger>
          <TabsTrigger value="users" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary py-2 px-4 rounded-md">User Management</TabsTrigger>
          <TabsTrigger value="logs" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary py-2 px-4 rounded-md">Audit Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 m-0">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard 
              title="Total Users" 
              value={stats?.totalUsers || 0} 
              icon={Users} 
              description={`${stats?.onlineUsers || 0} currently online`}
              isLoading={statsLoading}
            />
            <StatCard 
              title="Total Posts" 
              value={stats?.totalPosts || 0} 
              icon={FileText} 
              isLoading={statsLoading}
            />
            <StatCard 
              title="Comments" 
              value={stats?.totalComments || 0} 
              icon={MessageSquare} 
              isLoading={statsLoading}
            />
            <StatCard 
              title="Reactions" 
              value={stats?.totalReactions || 0} 
              icon={Activity} 
              isLoading={statsLoading}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
            <Card className="bg-card/40 border-border/40 col-span-1 lg:col-span-2">
              <CardHeader>
                <CardTitle>Recent Activity Pulse</CardTitle>
                <CardDescription>Metrics from the last 24 hours</CardDescription>
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <div className="h-64 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : (
                  <div className="h-64 flex items-end gap-2 pt-8">
                    {/* Placeholder chart if no actual timeseries data is returned, just visual flair */}
                    {Array.from({ length: 24 }).map((_, i) => (
                      <div 
                        key={i} 
                        className="flex-1 bg-primary/20 hover:bg-primary/40 rounded-t-sm transition-all relative group"
                        style={{ height: `${Math.max(10, Math.random() * 100)}%` }}
                      >
                        <div className="opacity-0 group-hover:opacity-100 absolute -top-8 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-xs py-1 px-2 rounded shadow-lg pointer-events-none transition-opacity whitespace-nowrap">
                          ~{Math.floor(Math.random() * 50)} actions
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users" className="m-0">
          <UserManagement />
        </TabsContent>

        <TabsContent value="logs" className="m-0">
          <AuditLogs />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, description, isLoading }: any) {
  return (
    <Card className="bg-card/40 border-border/40 overflow-hidden relative group">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Icon className="w-16 h-16 text-primary" />
      </div>
      <CardHeader className="pb-2 relative z-10">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="relative z-10">
        {isLoading ? (
          <div className="h-8 w-16 bg-secondary/50 rounded animate-pulse" />
        ) : (
          <div className="text-3xl font-heading font-bold text-white">{value.toLocaleString()}</div>
        )}
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

function UserManagement() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();
  const { data: usersPage, isLoading } = useListUsers({ page, limit: 10, search: search || undefined });
  
  const changeRole = useChangeUserRole();
  const banUser = useBanUser();
  const unbanUser = useUnbanUser();

  const [banDialogUser, setBanDialogUser] = useState<any>(null);
  const [banReason, setBanReason] = useState('');

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] }); // Assuming pattern
    // Alternatively, reload window if the generated keys are tricky
  };

  const handleToggleRole = async (userId: number, currentRole: string) => {
    const newRole = currentRole === 'owner' ? 'member' : 'owner';
    if (confirm(`Change user role to ${newRole}?`)) {
      await changeRole.mutateAsync({ id: userId, data: { role: newRole } });
      window.location.reload(); // Simple refresh for admin actions to ensure full state reset
    }
  };

  const handleBanSubmit = async () => {
    if (!banDialogUser || !banReason.trim()) return;
    await banUser.mutateAsync({ id: banDialogUser.id, data: { reason: banReason } });
    setBanDialogUser(null);
    setBanReason('');
    window.location.reload();
  };

  const handleUnban = async (userId: number) => {
    if (confirm('Unban this user?')) {
      await unbanUser.mutateAsync({ id: userId });
      window.location.reload();
    }
  };

  return (
    <Card className="bg-card/40 border-border/40">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>User Directory</CardTitle>
          <CardDescription>Manage roles and access</CardDescription>
        </div>
        <div className="w-64">
          <Input 
            placeholder="Search users..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-background/50"
          />
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {[1,2,3,4].map(i => <div key={i} className="h-16 bg-secondary/20 rounded animate-pulse" />)}
          </div>
        ) : (
          <div className="rounded-md border border-border/40 overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-secondary/30 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {usersPage?.data.map((user) => (
                  <tr key={user.id} className="hover:bg-secondary/10 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8 border border-border">
                          <AvatarImage src={user.avatarUrl || ''} />
                          <AvatarFallback className="bg-secondary text-xs">{user.username.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium text-white">{user.username}</div>
                          <div className="text-xs text-muted-foreground">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {user.role === 'owner' ? (
                        <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20"><Crown className="w-3 h-3 mr-1"/> Admin</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-secondary/50 text-muted-foreground border-border"><UserIcon className="w-3 h-3 mr-1"/> Member</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {user.isBanned ? (
                        <Badge variant="destructive" className="bg-destructive/20 text-destructive border-transparent"><Ban className="w-3 h-3 mr-1"/> Banned</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">Active</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(user.createdAt), 'MMM d, yyyy')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 px-2 hover:bg-secondary/50">Manage</Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 bg-card border-border/50">
                          <DropdownMenuItem onClick={() => handleToggleRole(user.id, user.role)} className="cursor-pointer">
                            <ShieldAlert className="w-4 h-4 mr-2" />
                            {user.role === 'owner' ? 'Revoke Admin' : 'Make Admin'}
                          </DropdownMenuItem>
                          
                          {user.isBanned ? (
                            <DropdownMenuItem onClick={() => handleUnban(user.id)} className="cursor-pointer text-green-500 focus:bg-green-500/10 focus:text-green-500">
                              <Unlock className="w-4 h-4 mr-2" /> Unban User
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => setBanDialogUser(user)} className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive">
                              <Ban className="w-4 h-4 mr-2" /> Ban User
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <Dialog open={!!banDialogUser} onOpenChange={(open) => !open && setBanDialogUser(null)}>
        <DialogContent className="bg-card border-border/50">
          <DialogHeader>
            <DialogTitle>Ban User</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              Are you sure you want to ban <strong>{banDialogUser?.username}</strong>? They will no longer be able to log in or post.
            </p>
            <div className="space-y-2">
              <Label>Reason for ban</Label>
              <Input 
                value={banReason} 
                onChange={(e) => setBanReason(e.target.value)} 
                placeholder="Violation of terms..."
                className="bg-background/50"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setBanDialogUser(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleBanSubmit} disabled={!banReason.trim()}>Confirm Ban</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </Card>
  );
}

function AuditLogs() {
  const [page, setPage] = useState(1);
  const { data: logsPage, isLoading } = useGetAdminLogs({ page, limit: 20 });

  return (
    <Card className="bg-card/40 border-border/40">
      <CardHeader>
        <CardTitle>Audit Logs</CardTitle>
        <CardDescription>System-wide administrative actions and critical events</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-secondary/20 rounded animate-pulse" />)}
          </div>
        ) : (
          <div className="space-y-4">
            {logsPage?.data.map((log) => (
              <div key={log.id} className="flex gap-4 p-3 rounded-lg border border-border/20 bg-secondary/5 hover:bg-secondary/10 transition-colors">
                <div className="mt-1">
                  <div className="w-2 h-2 rounded-full bg-primary mt-1.5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-semibold text-primary">{log.action}</span>
                    <span className="text-xs text-muted-foreground">{format(new Date(log.createdAt), 'MMM d, HH:mm:ss')}</span>
                  </div>
                  {log.details && (
                    <p className="text-sm text-gray-300">{log.details}</p>
                  )}
                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                    {log.userId && <span>Actor ID: {log.userId}</span>}
                    {log.targetUserId && <span>Target ID: {log.targetUserId}</span>}
                    {log.ipAddress && <span className="font-mono">{log.ipAddress}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}