import { getTournamentPoster } from '../../lib/tournamentsApi';

export default function TournamentCard({ tournament, loading, error, onRetry, onOpen }) {
  if (loading) {
    return (
      <div className="kdy-tcard kdy-tcard-skeleton" aria-busy="true">
        <div className="kdy-skel-line" style={{ width: '40%' }} />
        <div className="kdy-skel-line" style={{ width: '78%', height: '22px' }} />
        <div className="kdy-skel-line" style={{ width: '65%' }} />
        <div className="kdy-skel-line" style={{ width: '100%', height: '10px', marginTop: '1.5rem' }} />
      </div>
    );
  }

  if (error || !tournament) {
    return (
      <div className="kdy-error-box">
        <div>{error || 'Unable to load tournament details.'}</div>
        <div>
          <button type="button" className="kdy-btn-crimson kdy-btn-sm" onClick={onRetry}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const isFull = Boolean(tournament.is_full);
  const isClosed = tournament.status !== 'open';
  const maxTeams = tournament.max_teams || 4;
  const registeredCount = tournament.registered_count || 0;
  const percent = Math.min(100, Math.round((registeredCount / maxTeams) * 100));

  let statusLabel = 'OPEN';
  let statusClass = 'kdy-pill-open';
  if (isClosed) {
    statusLabel = tournament.status.toUpperCase();
    statusClass = 'kdy-pill-closed';
  } else if (isFull) {
    statusLabel = 'SLOTS FULL';
    statusClass = 'kdy-pill-full';
  }

  const posterUrl = getTournamentPoster(tournament);

  return (
    <button
      type="button"
      className={`kdy-tcard ${isFull || isClosed ? 'is-full' : ''}`}
      onClick={onOpen}
    >
      {posterUrl && (
        <div className="kdy-tcard-poster-wrap">
          <img
            src={posterUrl}
            alt={`${tournament.name} poster`}
            className="kdy-tcard-poster"
          />
        </div>
      )}

      <div className="kdy-tcard-top">
        <span className="kdy-pill kdy-pill-trial">ADMIN TRIAL</span>
        <span className={`kdy-pill ${statusClass}`}>{statusLabel}</span>
      </div>

      <h4 className="kdy-tcard-title">{tournament.name}</h4>
      <p className="kdy-tcard-sub">
        {tournament.game} • {tournament.mode} • {tournament.map_name}
      </p>

      <div className="kdy-progress-wrap">
        <div className="kdy-progress-header">
          <span>Slots Filled</span>
          <strong>
            {registeredCount} / {maxTeams} Teams Registered
          </strong>
        </div>
        <div className="kdy-progress-track">
          <div
            className={`kdy-progress-fill ${isFull || isClosed ? 'is-full' : ''}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="kdy-tcard-footer">
        <span>Entry: {tournament.entry_fee}</span>
        <span>View Details & Register →</span>
      </div>
    </button>
  );
}
