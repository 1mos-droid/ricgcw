import React from 'react';
import PageHeader from '../page/PageHeader';

/**
 * Legacy page header API. `section` (the old uppercase eyebrow) is no longer
 * shown; new pages should use components/page/PageHeader directly.
 */
export default function WorkspacePageHeader({ title, description, actions, breadcrumbs, meta, tabs }) {
  return <PageHeader title={title} description={description} actions={actions} breadcrumbs={breadcrumbs} meta={meta} tabs={tabs} />;
}
