import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = {
  type: string;
  minutes: number;
  points: number;
};

type ActivitiesResponse = {
  activities: Activity[];
};

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    getJson<ActivitiesResponse>('/api/activities')
      .then(({ activities: responseActivities }) => {
        if (active) setActivities(responseActivities);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Activities</h2>
        {loading && <p role="status" className="text-secondary">Loading activities...</p>}
        {error && <p role="alert" className="alert alert-danger">Unable to load activities.</p>}
        {!loading && !error && activities.length === 0 && (
          <p className="text-secondary">No activities yet.</p>
        )}
        {!loading && !error && activities.length > 0 && (
          <ul className="list-group list-group-flush">
            {activities.map((activity, index) => (
              <li className="list-group-item d-flex justify-content-between" key={index}>
                <span>{activity.type}</span>
                <span className="text-secondary">
                  {activity.minutes} minutes · {activity.points} points
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
