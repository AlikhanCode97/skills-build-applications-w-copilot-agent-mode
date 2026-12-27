import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = {
  title: string;
  reason: string;
  focus?: string;
};

type SuggestionsResponse = {
  suggestions: Suggestion[];
};

const userEmail = 'mona@example.com';

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const path = `/api/workouts/suggestions/${encodeURIComponent(userEmail)}`;

    getJson<SuggestionsResponse>(path)
      .then(({ suggestions: responseSuggestions }) => {
        if (active) setSuggestions(responseSuggestions);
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
        <h2 className="h4">Workout suggestions</h2>
        {loading && <p role="status" className="text-secondary">Loading workout suggestions...</p>}
        {error && (
          <p role="alert" className="alert alert-danger">
            Unable to load workout suggestions.
          </p>
        )}
        {!loading && !error && suggestions.length === 0 && (
          <p className="text-secondary">No workout suggestions yet.</p>
        )}
        {!loading && !error && suggestions.length > 0 && (
          <div className="row g-3">
            {suggestions.map((suggestion, index) => (
              <article className="col-md-6" key={index}>
                <div className="card">
                  <div className="card-body">
                    <h3 className="h5">{suggestion.title}</h3>
                    {suggestion.focus && <p className="badge text-bg-secondary">{suggestion.focus}</p>}
                    <p className="mb-0">{suggestion.reason}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
