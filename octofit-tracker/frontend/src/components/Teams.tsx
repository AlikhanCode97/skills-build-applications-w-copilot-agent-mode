import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = {
  name: string;
  mascot?: string;
  members?: string[];
};

type TeamsResponse = {
  teams: Team[];
};

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    getJson<TeamsResponse>('/api/teams')
      .then(({ teams: responseTeams }) => {
        if (active) setTeams(responseTeams);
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
        <h2 className="h4">Teams</h2>
        {loading && <p role="status" className="text-secondary">Loading teams...</p>}
        {error && <p role="alert" className="alert alert-danger">Unable to load teams.</p>}
        {!loading && !error && teams.length === 0 && (
          <p className="text-secondary">No teams yet.</p>
        )}
        {!loading && !error && teams.length > 0 && (
          <ul className="list-group list-group-flush">
            {teams.map((team, index) => (
              <li className="list-group-item" key={index}>
                <strong>{team.name}</strong>
                {team.mascot && <span className="text-secondary"> · {team.mascot}</span>}
                {team.members && team.members.length > 0 && (
                  <p className="mb-0 mt-1">{team.members.join(', ')}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
