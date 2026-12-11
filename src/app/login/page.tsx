
'use client';

import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft } from 'lucide-react';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useAuth } from '@/firebase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthError, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { AUTHORIZED_STAFF_EMAILS } from '@/lib/access';
import { useState } from 'react';
import { motion } from 'framer-motion';

const loginSchema = z.object({
  email: z.string().email('Invalid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [firebaseError, setFirebaseError] = useState<string | null>(null);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: AUTHORIZED_STAFF_EMAILS[0],
      password: '',
    },
  });

  const onSubmit: SubmitHandler<LoginFormData> = async (data) => {
    setFirebaseError(null);
    const email = data.email.trim().toLowerCase();
    if (!AUTHORIZED_STAFF_EMAILS.includes(email as (typeof AUTHORIZED_STAFF_EMAILS)[number])) {
      setFirebaseError('This email is not authorized for staff operations.');
      return;
    }
    try {
      const credential = await signInWithEmailAndPassword(auth, email, data.password);
      if (!AUTHORIZED_STAFF_EMAILS.includes((credential.user.email || '').trim().toLowerCase() as (typeof AUTHORIZED_STAFF_EMAILS)[number])) {
        await signOut(auth);
        setFirebaseError('This Firebase account is not the authorized staff account.');
        return;
      }
      toast({
        title: 'Login Successful',
        description: "You've been successfully logged in.",
      });
      router.push('/');
    } catch (error) {
      const authError = error as AuthError;
      let errorMessage = 'An unexpected error occurred.';
      switch (authError.code) {
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
          errorMessage = 'Invalid email or password.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Please enter a valid email address.';
          break;
        default:
          errorMessage = 'Login failed. Please try again.';
          break;
      }
      setFirebaseError(errorMessage);
      toast({
        title: 'Login Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  return (
    <motion.div 
      className="w-full max-w-md mx-auto login-shell"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="mb-6">
        <Button variant="ghost" asChild className="text-primary hover:text-primary/80">
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
          </Link>
        </Button>
      </div>
      <div className="login-intro">
        <span className="login-kicker">MARGAZHI’27 · STAFF WORKSPACE</span>
        <h1 className="login-title">Good to have you<br/>back on the floor.</h1>
        <p className="login-desc">Public access does not require an account. Sign in with an authorized staff account to manage catalogues and auction rounds.</p>
      </div>
      <Card className="login-card">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader className="login-card-header">
              <CardTitle className="login-card-title">Secure sign-in</CardTitle>
              <CardDescription className="text-foreground/40 uppercase tracking-widest text-[10px] font-black mt-2">
                Authorized access · Margazhi’27
              </CardDescription>
            </CardHeader>
            <CardContent className="login-card-content space-y-4">
              {firebaseError && (
                <div className="p-3 bg-destructive/10 border-2 border-destructive/20">
                  <p className="text-center text-[10px] font-black uppercase text-destructive tracking-widest">{firebaseError}</p>
                </div>
              )}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase tracking-[0.2em]">Email address</FormLabel>
                    <FormControl>
                      <Input placeholder="Authorized staff email" {...field} className="rounded-none border-2 border-foreground bg-card focus:ring-0 focus:border-primary" />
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
                    <FormLabel className="text-[10px] font-black uppercase tracking-[0.2em]">Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} className="rounded-none border-2 border-foreground bg-card focus:ring-0 focus:border-primary" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full h-14 vector-button bg-primary text-primary-foreground mt-6" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Authenticating...' : 'Sign in securely'}
              </Button>
            </CardContent>
          </form>
        </Form>
      </Card>
      <div className="mt-8 text-center">
        <p className="text-[10px] text-foreground/30 font-black uppercase tracking-[0.5em] italic">
          Unauthorized entry is prohibited.
        </p>
      </div>
    </motion.div>
  );
}
