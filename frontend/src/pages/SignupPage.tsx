import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function SignupPage() {
  useDocumentTitle('Create account');
  const navigate = useNavigate();
  const { signUp, isMockMode } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const result = await signUp(fullName, email, password);
      if (result.requiresEmailVerification) {
        setVerificationSent(true);
      } else {
        navigate('/onboarding');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-headline-lg text-on-surface">Create your account</h1>
          <Badge variant={isMockMode ? 'amber' : 'success'}>
            {isMockMode ? 'Mock auth' : 'Supabase live'}
          </Badge>
        </div>
        <p className="font-body text-body-md text-on-surface-variant">
          Start building your private study workspace on LearnQuest.
        </p>
      </div>

      {verificationSent ? (
        <div className="rounded-md bg-success/10 border border-success/30 p-4 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-label text-label-lg text-on-surface">Verify your email</p>
            <p className="font-body text-body-md text-on-surface-variant">
              We sent a confirmation link to <strong>{email}</strong>. Click it to activate your account, then sign in.
            </p>
          </div>
        </div>
      ) : (
        <>
          {formError ? (
            <div className="rounded-md bg-error-container/60 border border-error/30 p-3.5 flex items-start gap-2.5 text-on-error-container">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="font-body text-label-md">{formError}</p>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full name"
              name="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
              required
            />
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
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isMockMode ? 'Mock mode — not stored externally' : 'Minimum 6 characters'}
              minLength={isMockMode ? undefined : 6}
              required={!isMockMode}
            />

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>
        </>
      )}

      <p className="text-center font-body text-body-md text-on-surface-variant">
        Already have an account?{' '}
        <Link to="/login" className="font-label text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
