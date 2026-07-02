import { useState, useRef, useEffect } from 'react';
import { Link } from 'wouter';
import { keepPreviousData } from '@tanstack/react-query';
import { useListPosts, getListPostsQueryKey, useCreatePost, useTogglePin, useToggleHighlight, useDeletePost } from '@workspace/api-client-react';
import { useAuth } from '@/components/auth-provider';
import { useSocket } from '@/components/socket-provider';
import { useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { MessageSquare, ThumbsUp, Pin, Sparkles, MoreHorizontal, Trash, Image as ImageIcon, Link as LinkIcon, Video } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ReactionPicker } from '@/components/reaction-picker';

export default function Home() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  
  // Real-time updates
  useEffect(() => {
    if (!socket) return;
    
    const invalidatePosts = () => {
      queryClient.invalidateQueries({ queryKey: getListPostsQueryKey({ limit: 20 }) });
    };

    socket.on('post:created', invalidatePosts);
    socket.on('post:updated', invalidatePosts);
    socket.on('post:deleted', invalidatePosts);
    socket.on('reaction:updated', invalidatePosts);

    return () => {
      socket.off('post:created');
      socket.off('post:updated');
      socket.off('post:deleted');
      socket.off('reaction:updated');
    };
  }, [socket, queryClient]);

  const postsQueryKey = getListPostsQueryKey({ page, limit: 20, search: search || undefined });
  const { data: postsPage, isLoading } = useListPosts(
    { page, limit: 20, search: search || undefined },
    { query: { queryKey: postsQueryKey, placeholderData: keepPreviousData } },
  );

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-6 lg:p-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-white mb-2 tracking-tight">The Feed</h1>
          <p className="text-muted-foreground">What's happening right now.</p>
        </div>
        <div className="w-full md:w-64">
          <Input 
            placeholder="Search posts..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-card/50 border-border/50"
          />
        </div>
      </div>

      {user?.role === 'owner' && (
        <CreatePostForm />
      )}

      {isLoading && !postsPage ? (
        <div className="space-y-6 mt-8">
          {[1, 2, 3].map(i => (
            <Card key={i} className="bg-card/30 border-border/20 animate-pulse">
              <CardHeader className="flex flex-row items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-secondary/50" />
                <div className="space-y-2">
                  <div className="h-4 w-32 bg-secondary/50 rounded" />
                  <div className="h-3 w-24 bg-secondary/50 rounded" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-24 w-full bg-secondary/50 rounded-lg" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-6 mt-8">
          {postsPage?.data.length === 0 ? (
            <div className="text-center py-12 bg-card/30 rounded-2xl border border-border/20">
              <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium text-white mb-1">No posts found</h3>
              <p className="text-muted-foreground text-sm">Be the first to say something or adjust your search.</p>
            </div>
          ) : (
            postsPage?.data.map(post => (
              <PostCard key={post.id} post={post} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function CreatePostForm() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const createMutation = useCreatePost();
  const queryClient = useQueryClient();

  const handleSubmit = async () => {
    if (!title.trim()) return;
    try {
      await createMutation.mutateAsync({ data: { title, content } });
      setTitle('');
      setContent('');
      setIsExpanded(false);
      queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
    } catch (e) {
      console.error('Failed to create post', e);
    }
  };

  return (
    <Card className="bg-card/40 backdrop-blur-sm border-border/50 shadow-lg mb-8 overflow-hidden transition-all duration-300">
      <CardContent className="p-4 md:p-6">
        <div className="flex gap-4">
          <Avatar className="w-10 h-10 mt-1 border border-primary/20">
            <AvatarFallback className="bg-secondary">A</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-3">
            <Input 
              placeholder="What's on your mind? (Title)" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onFocus={() => setIsExpanded(true)}
              className="bg-background/50 border-transparent focus:border-primary text-lg font-medium py-6 px-4 rounded-xl"
            />
            {isExpanded && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                <Textarea 
                  placeholder="Add some details..." 
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="bg-background/50 border-transparent focus:border-primary min-h-[120px] rounded-xl resize-none mt-2"
                />
                <div className="flex items-center justify-between mt-4">
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary rounded-full">
                      <ImageIcon className="w-5 h-5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary rounded-full">
                      <LinkIcon className="w-5 h-5" />
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => setIsExpanded(false)}>Cancel</Button>
                    <Button 
                      onClick={handleSubmit} 
                      disabled={!title.trim() || createMutation.isPending}
                      className="glow-effect"
                    >
                      {createMutation.isPending ? 'Posting...' : 'Post'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PostCard({ post }: { post: any }) {
  const { user } = useAuth();
  const togglePin = useTogglePin();
  const toggleHighlight = useToggleHighlight();
  const deletePost = useDeletePost();
  const queryClient = useQueryClient();

  const handlePin = async () => {
    await togglePin.mutateAsync({ id: post.id });
    queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
  };

  const handleHighlight = async () => {
    await toggleHighlight.mutateAsync({ id: post.id });
    queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this post?')) {
      await deletePost.mutateAsync({ id: post.id });
      queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
    }
  };

  return (
    <Card className={`relative bg-card/60 border-border/40 hover:border-border/80 transition-all duration-300 overflow-hidden ${post.isHighlighted ? 'highlight-post' : ''}`}>
      {post.isPinned && (
        <div className="absolute top-0 right-6 px-3 py-1 bg-accent/20 text-accent text-xs font-bold rounded-b-md flex items-center gap-1 z-10">
          <Pin className="w-3 h-3 fill-current" /> Pinned
        </div>
      )}
      
      <CardHeader className="pb-3 flex flex-row items-start justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10 border border-primary/20">
            <AvatarImage src={post.author?.avatarUrl || ''} />
            <AvatarFallback className="bg-secondary">{post.author?.username.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white">{post.author?.username}</span>
              {post.author?.role === 'owner' && (
                <Badge variant="secondary" className="bg-primary/20 text-primary hover:bg-primary/30 px-1.5 py-0 text-[10px] uppercase">Admin</Badge>
              )}
            </div>
            <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>
          </div>
        </div>
        
        {user?.role === 'owner' && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-white -mr-2">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={handlePin} className="gap-2 cursor-pointer">
                <Pin className="w-4 h-4" /> {post.isPinned ? 'Unpin Post' : 'Pin Post'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleHighlight} className="gap-2 cursor-pointer">
                <Sparkles className="w-4 h-4" /> {post.isHighlighted ? 'Remove Highlight' : 'Highlight Post'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleDelete} className="gap-2 text-destructive focus:bg-destructive/10 cursor-pointer">
                <Trash className="w-4 h-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </CardHeader>
      
      <CardContent className="pb-4">
        <Link href={`/posts/${post.id}`} className="block group">
          <h2 className={`font-heading font-bold text-white mb-2 group-hover:text-primary transition-colors ${post.isHighlighted ? 'text-2xl' : 'text-xl'}`}>
            {post.title}
          </h2>
          {post.content && (
            <p className="text-muted-foreground text-sm/relaxed line-clamp-3 mb-4">
              {post.content}
            </p>
          )}
        </Link>
        
        {post.imageUrls && post.imageUrls.length > 0 && (
          <div className="mt-4 rounded-xl overflow-hidden border border-border/30">
            <img src={post.imageUrls[0]} alt="Post attachment" className="w-full h-auto max-h-96 object-cover" />
          </div>
        )}
      </CardContent>
      
      <CardFooter className="pt-0 border-t border-border/20 pt-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <ReactionPicker postId={post.id} summary={post.reactionSummary || { total: post.reactionsCount, byEmoji: {} }} userReaction={post.userReaction} />
        </div>
        
        <Link href={`/posts/${post.id}`}>
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-white hover:bg-secondary/50 rounded-full">
            <MessageSquare className="w-4 h-4 mr-2" />
            {post.commentsCount} Comments
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}