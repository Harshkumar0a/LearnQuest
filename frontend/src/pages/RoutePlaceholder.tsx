import { ArrowRight, Construction } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export interface RoutePlaceholderProps {
  title: string;
  description: string;
  stitchScreen: string;
  plannedFeatures: string[];
  backTo?: string;
  backLabel?: string;
}

export function RoutePlaceholder({
  title,
  description,
  stitchScreen,
  plannedFeatures,
  backTo = '/',
  backLabel = 'Back to dashboard',
}: RoutePlaceholderProps) {
  useDocumentTitle(title);

  return (
    <div className="space-y-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <Badge variant="amber">
            <Construction className="h-3.5 w-3.5" aria-hidden="true" />
            Ready for implementation
          </Badge>
          <h2 className="font-display text-headline-lg text-on-surface">{title}</h2>
          <p className="font-body text-body-lg text-on-surface-variant max-w-2xl">{description}</p>
        </div>
        <Link to={backTo}>
          <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
            {backLabel}
          </Button>
        </Link>
      </div>

      <Card variant="elevated" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-title-lg text-on-surface">Stitch Design Reference</h3>
          <span className="font-mono text-label-md text-primary bg-surface-variant/70 px-2.5 py-1 rounded-full">
            {stitchScreen}
          </span>
        </div>
        <p className="font-body text-body-md text-on-surface-variant">
          This route is wired into LearnQuest&apos;s responsive router and styled with the project design tokens.
          No real API keys or AI services are active during initial setup.
        </p>
        <ul className="grid sm:grid-cols-2 gap-3 pt-1">
          {plannedFeatures.map((feature) => (
            <li
              key={feature}
              className="rounded-md bg-surface-container-low border border-outline-variant px-4 py-3 font-body text-body-md text-on-surface"
            >
              {feature}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
