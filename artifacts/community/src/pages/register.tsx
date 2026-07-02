import { useState } from 'react';
import { useLocation, Link } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useRegister, getGetMeQueryKey } from '@workspace/api-client-react';
import { useAuth } from '@/components/auth-provider';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useSettings } from '@/components/settings-provider';

const registerSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').max(32, 'Username cannot exceed 32 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export default function Register() {
  const [, setLocation] = useLocation();
  const registerMutation = useRegister();
  const { setAccessToken, setUser } = useAuth();
  const queryClient = useQueryClient();
  const { settings } = useSettings();

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    try {
      const res = await registerMutation.mutateAsync({ data: values });
      setAccessToken(res.accessToken);
      setUser(res.user);
      queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      setLocation('/');
    } catch (error) {
      console.error('Registration failed', error);
      form.setError('root', { message: 'Registration failed. Username or email might be taken.' });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="w-full max-w-md bg-card/60 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl p-8 relative z-10">
        <div className="text-center mb-8">
          {settings?.logoUrl ? (
            <img src={settings.logoUrl} alt="Logo" className="w-12 h-12 rounded-xl mx-auto mb-4" />
          ) : (
            <div className="w-12 h-12 bg-primary rounded-xl mx-auto mb-4 flex items-center justify-center font-bold text-white text-xl shadow-[0_0_20px_rgba(139,92,246,0.6)]">
              C
            </div>
          )}
          <h1 className="text-3xl font-heading font-bold text-white mb-2">Join the Club</h1>
          <p className="text-muted-foreground text-sm">Create an account to join the conversation</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white/80">Username</FormLabel>
                  <FormControl>
                    <Input placeholder="johndoe" {...field} className="bg-background/50 border-border focus:border-primary transition-colors" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white/80">Email</FormLabel>
                  <FormControl>
                    <Input placeholder="you@example.com" {...field} className="bg-background/50 border-border focus:border-primary transition-colors" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white/80">Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} className="bg-background/50 border-border focus:border-primary transition-colors" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {form.formState.errors.root && (
              <p className="text-sm font-medium text-destructive mt-2">{form.formState.errors.root.message}</p>
            )}

            <Button type="submit" className="w-full mt-6 glow-effect font-medium" disabled={registerMutation.isPending}>
              {registerMutation.isPending ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>
        </Form>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="text-primary hover:text-primary/80 font-medium transition-colors">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}