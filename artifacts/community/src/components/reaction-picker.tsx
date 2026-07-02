import { useState, useRef } from 'react';
import { useAddPostReaction, useRemovePostReaction, useAddCommentReaction, useRemoveCommentReaction } from '@workspace/api-client-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '😠'];

interface ReactionSummary {
  total: number;
  byEmoji: Record<string, number>;
}

export function ReactionPicker({ 
  postId, 
  commentId, 
  summary, 
  userReaction 
}: { 
  postId?: number;
  commentId?: number;
  summary: ReactionSummary;
  userReaction?: string | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  
  const addPostReaction = useAddPostReaction();
  const removePostReaction = useRemovePostReaction();
  const addCommentReaction = useAddCommentReaction();
  const removeCommentReaction = useRemoveCommentReaction();

  const handleReact = async (emoji: string) => {
    setIsOpen(false);
    
    const isRemoving = userReaction === emoji;
    
    try {
      if (postId) {
        if (isRemoving) {
          await removePostReaction.mutateAsync({ id: postId });
        } else {
          await addPostReaction.mutateAsync({ id: postId, data: { emoji } });
        }
      } else if (commentId) {
        if (isRemoving) {
          await removeCommentReaction.mutateAsync({ id: commentId });
        } else {
          await addCommentReaction.mutateAsync({ id: commentId, data: { emoji } });
        }
      }
      
      // Real-time will handle invalidation mostly, but optimistic update is nice
      // For now, we'll let socket.io trigger the refetch
    } catch (e) {
      console.error('Failed to react', e);
    }
  };

  // Convert summary.byEmoji to an array for display
  const topReactions = Object.entries(summary.byEmoji || {})
    .filter(([_, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <div className="flex items-center gap-1">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button 
            variant="ghost" 
            size="sm" 
            className={cn(
              "rounded-full px-3 h-8 text-muted-foreground hover:text-white hover:bg-secondary/50",
              userReaction && "bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary"
            )}
          >
            {topReactions.length > 0 ? (
              <span className="flex items-center gap-1.5">
                <span className="flex -space-x-1">
                  {topReactions.map(([emoji]) => (
                    <span key={emoji} className="text-sm">{emoji}</span>
                  ))}
                </span>
                <span className="text-xs font-medium ml-1">{summary.total}</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <span className="text-sm opacity-70">👍</span>
                <span className="text-xs font-medium">React</span>
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2 bg-card border-border/50 rounded-full" align="start" sideOffset={8}>
          <div className="flex gap-1">
            {EMOJIS.map(emoji => (
              <button
                key={emoji}
                onClick={() => handleReact(emoji)}
                className={cn(
                  "w-10 h-10 flex items-center justify-center text-xl rounded-full hover:bg-secondary transition-transform hover:scale-125 active:scale-95",
                  userReaction === emoji && "bg-primary/20 ring-1 ring-primary/50"
                )}
              >
                {emoji}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}