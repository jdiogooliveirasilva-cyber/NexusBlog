import { useState } from 'react';
import { useGetUser, getGetUserQueryKey } from '@workspace/api-client-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { format } from 'date-fns';
import { Calendar, MessageSquare, ShieldAlert } from 'lucide-react';

export default function Profile({ id }: { id?: number }) {
  const { data: userProfile, isLoading } = useGetUser(id!, {
    query: { enabled: !!id, queryKey: getGetUserQueryKey(id!) }
  });

  if (isLoading) {
    return (
      <div className="flex-1 max-w-3xl w-full mx-auto p-4 md:p-8 animate-pulse">
        <div className="h-48 w-full bg-secondary/50 rounded-xl mb-16 relative">
          <div className="absolute -bottom-12 left-8 w-24 h-24 rounded-full bg-background border-4 border-background overflow-hidden">
            <div className="w-full h-full bg-secondary/80" />
          </div>
        </div>
        <div className="space-y-4 px-8">
          <div className="h-8 w-48 bg-secondary/50 rounded" />
          <div className="h-4 w-32 bg-secondary/50 rounded" />
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <h2 className="text-xl text-muted-foreground">User not found</h2>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto pb-12">
      {/* Banner */}
      <div className="h-48 md:h-64 w-full bg-gradient-to-r from-primary/40 to-accent/40 relative">
        <div className="absolute inset-0 bg-background/20 backdrop-blur-[2px]" />
        
        {/* Avatar */}
        <div className="absolute -bottom-16 left-6 md:left-12 flex items-end gap-4">
          <Avatar className="w-32 h-32 border-4 border-background shadow-2xl bg-card">
            <AvatarImage src={userProfile.avatarUrl || ''} className="object-cover" />
            <AvatarFallback className="text-4xl bg-secondary text-secondary-foreground font-heading">
              {userProfile.username.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>

      <div className="pt-20 px-6 md:px-12 flex flex-col md:flex-row gap-8 items-start">
        <div className="flex-1 space-y-6 w-full">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-heading font-bold text-white">{userProfile.username}</h1>
              {userProfile.role === 'owner' && (
                <Badge variant="default" className="bg-primary hover:bg-primary text-primary-foreground font-bold px-2 py-0.5 shadow-[0_0_10px_rgba(139,92,246,0.5)]">
                  <ShieldAlert className="w-3 h-3 mr-1" />
                  Admin
                </Badge>
              )}
              {userProfile.isBanned && (
                <Badge variant="destructive" className="font-bold">Banned</Badge>
              )}
            </div>
            
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground font-medium">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                Joined {format(new Date(userProfile.createdAt), 'MMMM yyyy')}
              </div>
            </div>
          </div>

          <Card className="bg-card/40 border-border/40">
            <CardContent className="p-6">
              <h3 className="text-lg font-heading font-semibold text-white mb-2">About</h3>
              {userProfile.bio ? (
                <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">{userProfile.bio}</p>
              ) : (
                <p className="text-muted-foreground italic">This user hasn't written a bio yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}