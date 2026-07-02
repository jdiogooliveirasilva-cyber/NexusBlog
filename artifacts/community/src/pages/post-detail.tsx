import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { 
  useGetPost, getGetPostQueryKey,
  useListComments, getListCommentsQueryKey,
  useCreateComment, useDeleteComment
} from '@workspace/api-client-react';
import { useAuth } from '@/components/auth-provider';
import { useSocket } from '@/components/socket-provider';
import { useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, format } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, MoreHorizontal, Trash, Reply, Clock } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ReactionPicker } from '@/components/reaction-picker';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';

export default function PostDetail({ id }: { id?: number }) {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { socket } = useSocket();
  const queryClient = useQueryClient();
  const [commentContent, setCommentContent] = useState('');
  const createComment = useCreateComment();

  useEffect(() => {
    if (!socket || !id) return;
    
    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getListCommentsQueryKey(id) });
    };

    socket.on('post:updated', invalidate);
    socket.on('comment:created', invalidate);
    socket.on('comment:deleted', invalidate);
    socket.on('reaction:updated', invalidate);

    return () => {
      socket.off('post:updated');
      socket.off('comment:created');
      socket.off('comment:deleted');
      socket.off('reaction:updated');
    };
  }, [socket, id, queryClient]);

  const { data: post, isLoading: isLoadingPost } = useGetPost(id!, {
    query: { enabled: !!id, queryKey: getGetPostQueryKey(id!) }
  });

  const { data: commentsPage, isLoading: isLoadingComments } = useListComments(id!, {
    query: { enabled: !!id, queryKey: getListCommentsQueryKey(id!) }
  });

  if (!id) return null;

  if (isLoadingPost) {
    return (
      <div className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-6 lg:p-8 animate-pulse">
        <div className="h-8 w-24 bg-secondary/50 rounded mb-8" />
        <div className="bg-card/30 rounded-2xl p-6 border border-border/20">
          <div className="h-10 w-3/4 bg-secondary/50 rounded mb-6" />
          <div className="h-4 w-full bg-secondary/50 rounded mb-2" />
          <div className="h-4 w-5/6 bg-secondary/50 rounded mb-2" />
          <div className="h-4 w-4/6 bg-secondary/50 rounded" />
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <h2 className="text-2xl font-bold text-white mb-2">Post not found</h2>
        <Button onClick={() => setLocation('/')}>Back to Feed</Button>
      </div>
    );
  }

  const handlePostComment = async () => {
    if (!commentContent.trim()) return;
    try {
      await createComment.mutateAsync({ 
        postId: id, 
        data: { content: commentContent } 
      });
      setCommentContent('');
      queryClient.invalidateQueries({ queryKey: getListCommentsQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(id) });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-6 lg:p-8 pb-32">
      <Button 
        variant="ghost" 
        className="mb-6 -ml-4 text-muted-foreground hover:text-white"
        onClick={() => setLocation('/')}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to feed
      </Button>

      <Card className={`bg-card border-border/50 shadow-xl overflow-hidden mb-8 ${post.isHighlighted ? 'highlight-post' : ''}`}>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Avatar className="w-12 h-12 border-2 border-primary/20">
                <AvatarImage src={post.author?.avatarUrl || ''} />
                <AvatarFallback className="bg-secondary text-lg">{post.author?.username.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-lg">{post.author?.username}</span>
                  {post.author?.role === 'owner' && (
                    <Badge variant="secondary" className="bg-primary/20 text-primary hover:bg-primary/30 px-1.5 py-0 text-[10px] uppercase">Admin</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{format(new Date(post.createdAt), 'MMM d, yyyy • h:mm a')}</span>
                </div>
              </div>
            </div>
          </div>
          
          <h1 className="text-3xl font-heading font-bold text-white leading-tight">
            {post.title}
          </h1>
        </CardHeader>
        
        <CardContent>
          {post.content && (
            <div className="prose prose-invert prose-p:text-gray-300 prose-headings:text-white max-w-none text-lg leading-relaxed whitespace-pre-wrap mb-8">
              {post.content}
            </div>
          )}

          {post.imageUrls && post.imageUrls.length > 0 && (
            <div className="grid gap-2 mb-8">
              {post.imageUrls.map((url, i) => (
                <img key={i} src={url} alt={`Attachment ${i+1}`} className="w-full h-auto rounded-xl border border-border/50" />
              ))}
            </div>
          )}

          <Separator className="bg-border/50 mb-4" />
          
          <div className="flex items-center gap-4">
            <ReactionPicker postId={post.id} summary={post.reactionSummary} userReaction={post.userReaction} />
            <span className="text-sm text-muted-foreground font-medium">{post.commentsCount} Comments</span>
          </div>
        </CardContent>
      </Card>

      <div className="mb-8">
        <h3 className="text-xl font-heading font-bold text-white mb-4">Discussion</h3>
        
        <div className="bg-card/40 border border-border/40 p-4 rounded-2xl mb-8 flex gap-4">
          <Avatar className="w-10 h-10 mt-1">
            <AvatarImage src={user?.avatarUrl || ''} />
            <AvatarFallback className="bg-secondary">{user?.username?.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-3">
            <Textarea 
              placeholder="Join the conversation..." 
              value={commentContent}
              onChange={(e) => setCommentContent(e.target.value)}
              className="bg-background/50 border-border focus:border-primary min-h-[100px] resize-none rounded-xl"
            />
            <div className="flex justify-end">
              <Button 
                onClick={handlePostComment}
                disabled={!commentContent.trim() || createComment.isPending}
                className="glow-effect"
              >
                {createComment.isPending ? 'Posting...' : 'Comment'}
              </Button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {isLoadingComments ? (
            <div className="animate-pulse space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="flex gap-4">
                  <div className="w-10 h-10 bg-secondary/50 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 bg-secondary/50 rounded" />
                    <div className="h-16 w-full bg-secondary/50 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            commentsPage?.data.map(comment => (
              <CommentNode key={comment.id} comment={comment} postId={post.id} level={0} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function CommentNode({ comment, postId, level }: { comment: any, postId: number, level: number }) {
  const { user } = useAuth();
  const deleteComment = useDeleteComment();
  const queryClient = useQueryClient();
  const [isReplying, setIsReplying] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const createComment = useCreateComment();

  const handleDelete = async () => {
    if (confirm('Delete this comment?')) {
      await deleteComment.mutateAsync({ id: comment.id });
      queryClient.invalidateQueries({ queryKey: getListCommentsQueryKey(postId) });
    }
  };

  const handleReply = async () => {
    if (!replyContent.trim()) return;
    await createComment.mutateAsync({
      postId,
      data: { content: replyContent, parentId: comment.id }
    });
    setReplyContent('');
    setIsReplying(false);
    queryClient.invalidateQueries({ queryKey: getListCommentsQueryKey(postId) });
  };

  const isOwnerOrAuthor = user?.role === 'owner' || user?.id === comment.authorId;

  return (
    <div className={`flex gap-3 md:gap-4 relative ${level > 0 ? 'mt-4' : ''}`}>
      {level > 0 && (
        <div className="absolute -left-6 md:-left-8 top-0 bottom-0 w-px bg-border/40" />
      )}
      
      <div className="flex flex-col items-center">
        <Avatar className="w-8 h-8 md:w-10 md:h-10 border border-primary/20 z-10 bg-card">
          <AvatarImage src={comment.author?.avatarUrl || ''} />
          <AvatarFallback className="bg-secondary text-xs md:text-sm">{comment.author?.username.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="bg-card/50 border border-border/40 rounded-2xl rounded-tl-sm p-4 relative group">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white text-sm">{comment.author?.username}</span>
              {comment.author?.role === 'owner' && (
                <Badge variant="secondary" className="bg-primary/20 text-primary h-4 px-1 text-[9px] uppercase">Admin</Badge>
              )}
              <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(comment.createdAt))}</span>
            </div>

            {isOwnerOrAuthor && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 right-2">
                    <MoreHorizontal className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-32">
                  <DropdownMenuItem onClick={handleDelete} className="text-destructive focus:bg-destructive/10 cursor-pointer">
                    <Trash className="w-4 h-4 mr-2" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
          
          <p className="text-sm md:text-base text-gray-300 whitespace-pre-wrap break-words">{comment.content}</p>
          
          <div className="flex items-center gap-4 mt-3">
            <ReactionPicker 
              commentId={comment.id} 
              summary={{ total: comment.reactionsCount, byEmoji: {} }} // API may need to return byEmoji for comments too, mocking for now
              userReaction={comment.userReaction} 
            />
            {level < 3 && (
              <Button variant="ghost" size="sm" className="h-6 px-2 text-xs text-muted-foreground hover:text-white" onClick={() => setIsReplying(!isReplying)}>
                <Reply className="w-3 h-3 mr-1" /> Reply
              </Button>
            )}
          </div>
        </div>

        {isReplying && (
          <div className="mt-3 flex gap-3">
            <Avatar className="w-8 h-8">
              <AvatarFallback className="bg-secondary">{user?.username?.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 flex gap-2">
              <Input 
                value={replyContent} 
                onChange={e => setReplyContent(e.target.value)} 
                placeholder="Write a reply..." 
                className="h-8 text-sm bg-background/50"
                autoFocus
              />
              <Button size="sm" className="h-8 px-3" onClick={handleReply}>Reply</Button>
            </div>
          </div>
        )}

        {comment.replies && comment.replies.length > 0 && (
          <div className="ml-2 md:ml-4 border-l border-border/40 pl-4 md:pl-6 relative mt-4 space-y-4">
            {comment.replies.map((reply: any) => (
              <CommentNode key={reply.id} comment={reply} postId={postId} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}