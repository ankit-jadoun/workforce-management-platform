import { ArrowDownLeft, ArrowUpRight, Check, CircleUserRound, MailPlus, ShieldCheck, UserRoundPlus, UserRoundPen, Archive } from 'lucide-react';

type Activity = { id: string; type: string; actorName: string; subjectName: string | null; createdAt: string };
const icons = {
  signed_in: ArrowUpRight, invited: MailPlus, invitation_accepted: ArrowDownLeft,
  email_verified: ShieldCheck, account_activated: Check, account_deactivated: CircleUserRound,
  employee_created: UserRoundPlus, employee_updated: UserRoundPen, employee_archived: Archive,
  employee_status_changed: Check,
};
const labels: Record<string, string> = {
  signed_in: 'Signed in', invited: 'Invitation sent', invitation_accepted: 'Invitation accepted',
  email_verified: 'Email verified', account_activated: 'Account activated', account_deactivated: 'Account deactivated',
  employee_created: 'Employee added', employee_updated: 'Employee profile updated', employee_archived: 'Employee archived',
  employee_status_changed: 'Employment status changed',
};

function activityDetail(item: Activity) {
  if (item.type === 'signed_in') return `${item.actorName} signed in to the workspace`;
  const subject = item.subjectName ?? 'A team member';
  return `${item.actorName} · ${subject}`;
}

function timeLabel(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}

export function ActivityFeed({ activities }: { activities: Activity[] }) {
  return (
    <section className="dashboard-panel feed-panel" aria-labelledby="activity-feed-title">
      <div className="dashboard-panel-heading">
        <div><span className="panel-kicker">THE LATEST</span><h2 id="activity-feed-title">Recent activity</h2></div>
      </div>
      {activities.length ? <div className="activity-feed">
        {activities.map((item) => {
          const Icon = icons[item.type as keyof typeof icons] ?? CircleUserRound;
          return <article className="activity-feed-row" key={item.id}>
            <span className="activity-feed-icon"><Icon size={15} /></span>
            <div><strong>{labels[item.type] ?? 'Workspace update'}</strong><span>{activityDetail(item)}</span></div>
            <time dateTime={item.createdAt}>{timeLabel(item.createdAt)}</time>
          </article>;
        })}
      </div> : <p className="feed-empty">No recent activity yet. New workspace updates will appear here.</p>}
    </section>
  );
}
