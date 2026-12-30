import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Input } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { authService } from '@/services';

export function ForgotPasswordPage() {
  useDocumentTitle('Reset password');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const result = await authService.requestPasswordReset(email);
      setMessage(result.message);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="font-display text-headline-lg text-on-surface">Reset password</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Enter your account email and we will send a password recovery link.
        </p>
      </div>

      {formError ? (
        <div className="rounded-md bg-error-container/60 border border-error/30 p-3.5 flex items-start gap-2.5 text-on-error-container">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p className="font-body text-label-md">{formError}</p>
        </div>
      ) : null}

      {message ? (
        <div className="rounded-md bg-success/10 border border-success/30 p-4 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
          <p className="font-body text-body-md text-on-surface">{message}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email address"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.edu"
            required
          />
          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? 'Sending...' : 'Send reset link'}
          </Button>
        </form>
      )}

      <p className="text-center font-body text-body-md text-on-surface-variant">
        Remembered it?{' '}
        <Link to="/login" className="font-label text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </Card>
  );
}
