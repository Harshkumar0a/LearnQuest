import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function LoginPage() {
  useDocumentTitle('Sign in');
  const navigate = useNavigate();
  const { signIn, isMockMode } = useAuth();

  const [email, setEmail] = useState(isMockMode ? 'arjun.mehta@example.edu' : '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate('/');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-headline-lg text-on-surface">Welcome back</h1>
          <Badge variant={isMockMode ? 'amber' : 'success'}>
            {isMockMode ? 'Mock auth' : 'Supabase live'}
          </Badge>
        </div>
        <p className="font-body text-body-md text-on-surface-variant">
          Sign in to continue your learning streak.
        </p>
      </div>

      {formError ? (
        <div className="rounded-md bg-error-container/60 border border-error/30 p-3.5 flex items-start gap-2.5 text-on-error-container">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p className="font-body text-label-md">{formError}</p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.edu"
          required
        />

        <Input
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={isMockMode ? 'Enter any password in mock mode' : 'Your password'}
          required={!isMockMode}
          labelAction={
            <Link to="/forgot-password" className="font-label text-label-md text-primary hover:underline">
              Forgot password?
            </Link>
          }
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="p-1.5 rounded-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? 'Signing in...' : 'Sign in to LEARNQUEST'}
        </Button>
      </form>

      <p className="text-center font-body text-body-md text-on-surface-variant">
        New to LEARNQUEST?{' '}
        <Link to="/signup" className="font-label text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </Card>
  );
}
