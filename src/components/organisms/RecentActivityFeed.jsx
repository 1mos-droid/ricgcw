import React from 'react';
import { Activity } from 'lucide-react';
import Section from '../page/Section';
import EmptyState from '../page/EmptyState';
import UserAvatar from '../atoms/UserAvatar';

const RecentActivityFeed = ({ activities = [], title = 'Recent activity' }) => (
  <Section title={title} padding="none" sx={{ height: '100%' }}>
    {activities.length === 0 ? (
      <EmptyState compact icon={Activity} title="No recent activity" description="Changes across the workspace show up here." />
    ) : (
      <ul style={{ listStyle: 'none', margin: 0, padding: '4px 0' }}>
        {activities.map((activity) => (
          <li key={activity.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 20px' }}>
            <UserAvatar name={activity.userName} src={activity.userImage} size={32} />
            <div style={{ minWidth: 0, display: 'grid', gap: 2 }}>
              <span style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{activity.userName}</strong>
                {' '}{activity.action}{' '}
                <strong style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{activity.target}</strong>
              </span>
              <span className="mono" style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{activity.timestamp}</span>
            </div>
          </li>
        ))}
      </ul>
    )}
  </Section>
);

export default RecentActivityFeed;
