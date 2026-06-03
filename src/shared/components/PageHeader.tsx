import * as React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getDefaultDashboardPath } from '@/utils/authorization';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/shared/components/ui/breadcrumb/breadcrumb';

export type PageHeaderCrumb = { label: string; to?: string };

export type PageHeaderProps = {
  title: string;
  /** Segments after Home. Last item should omit `to` (current page). Omit entirely to show Home → {title}. */
  items?: PageHeaderCrumb[];
  description?: string;
};

/**
 * Page title stack: shared Breadcrumb UI (shadcn-style) + title + optional description.
 */
export function PageHeader({ title, items, description }: PageHeaderProps) {
  const { user } = useAuth();
  const homePath = getDefaultDashboardPath(user);
  const segments: PageHeaderCrumb[] = items?.length ? items : [{ label: title }];
  const crumbs: PageHeaderCrumb[] = [{ label: 'Home', to: homePath }, ...segments];

  return (
    <header className="mb-6">
      <Breadcrumb>
        <BreadcrumbList className="mb-1.5 text-[#6b7280]">
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;
            return (
              <React.Fragment key={`${crumb.label}-${index}`}>
                {index > 0 ? <BreadcrumbSeparator className="text-[#9ca3af]" /> : null}
                <BreadcrumbItem>
                  {isLast ? (
                    <BreadcrumbPage className="font-medium text-[#111827]">{crumb.label}</BreadcrumbPage>
                  ) : crumb.to ? (
                    <BreadcrumbLink asChild>
                      <Link to={crumb.to} className="text-[#6b7280] hover:text-[#111827]">
                        {crumb.label}
                      </Link>
                    </BreadcrumbLink>
                  ) : (
                    <span className="text-[#6b7280]">{crumb.label}</span>
                  )}
                </BreadcrumbItem>
              </React.Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
      <h1 className="text-2xl font-bold text-[#043463] sm:text-3xl">{title}</h1>
      {description ? <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#6b7280]">{description}</p> : null}
    </header>
  );
}
