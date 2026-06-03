/**
 * Credit-role page header: breadcrumb + title via shared PageHeader.
 */
import { PageHeader, type PageHeaderCrumb } from '@/shared/components/PageHeader';

export interface CreditPageHeaderProps {
  title: string;
  description?: string;
  /** Breadcrumb segments after Home (e.g. `[{ label: 'Dashboard' }]`). Omit to use title as the current crumb. */
  items?: PageHeaderCrumb[];
}

export function CreditPageHeader({ title, description, items }: CreditPageHeaderProps) {
  return <PageHeader title={title} description={description} items={items} />;
}
