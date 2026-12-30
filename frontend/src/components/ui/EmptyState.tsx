import type { ReactNode } from 'react';
import { Card } from './Card';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Card variant="tonal" className="flex flex-col items-center justify-center text-center py-12 px-6 gap-4">
      <div className="w-12 h-12 rounded-DEFAULT bg-surface-container-lowest border border-outline-variant flex items-center justify-center text-primary">
        {icon}
      </div>
      <div className="max-w-md space-y-1.5">
        <h3 className="font-display text-title-lg text-on-surface">{title}</h3>
        <p className="font-body text-body-md text-on-surface-variant">{description}</p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </Card>
  );
}
