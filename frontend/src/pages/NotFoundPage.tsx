import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, EmptyState } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');

  return (
    <div className="py-16">
      <EmptyState
        icon={<Compass className="h-6 w-6" />}
        title="Page not found"
        description="That route doesn't exist in this LearnQuest workspace yet. Head back to the dashboard to continue studying."
        action={
          <Link to="/">
            <Button>Go to dashboard</Button>
          </Link>
        }
      />
    </div>
  );
}
