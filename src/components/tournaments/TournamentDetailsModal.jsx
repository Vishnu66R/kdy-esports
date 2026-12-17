import { useEffect } from 'react';
import { getTournamentPoster } from '../../lib/tournamentsApi';

export default function TournamentDetailsModal({
  tournament,
  onClose,
  onRegisterClick,
  onViewTeamsClick,
}) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  if (!tournament) return null;

  const maxTeams = tournament.max_teams || 4;
  const registeredCount = tournament.registered_count || 0;
  const isFull = Boolean(tournament.is_full);
  const isClosed = tournament.status !== 'open';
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

  let registerLabel = 'Register';
  if (isClosed) {
    registerLabel = 'Closed';
  } else if (isFull) {
    registerLabel = `Slots Full (${maxTeams}/${maxTeams})`;
  }

  const posterUrl = getTournamentPoster(tournament);

  return (
    <div
      className="kdy-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kdy-details-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kdy-modal">
        <div className="kdy-modal-header">
          <div>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
              <span className="kdy-pill kdy-pill-trial">ADMIN TRIAL</span>
              <span className={`kdy-pill ${statusClass}`}>{statusLabel}</span>
            </div>
            <h3 id="kdy-details-title" className="kdy-modal-title">
              {tournament.name}
            </h3>
          </div>
          <button
            type="button"
            className="kdy-close-btn"
            aria-label="Close modal"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {posterUrl && (
          <div className="kdy-modal-poster-wrap">
            <img
              src={posterUrl}
              alt={`${tournament.name} poster`}
              className="kdy-modal-poster"
            />
          </div>
        )}

        <div className="kdy-details-grid">
          <div className="kdy-detail-item">
            <span className="kdy-detail-label">Game</span>
            <span className="kdy-detail-value">{tournament.game}</span>
          </div>
          <div className="kdy-detail-item">
            <span className="kdy-detail-label">Mode</span>
            <span className="kdy-detail-value">{tournament.mode}</span>
          </div>
          <div className="kdy-detail-item">
            <span className="kdy-detail-label">Map</span>
            <span className="kdy-detail-value">{tournament.map_name}</span>
          </div>
          <div className="kdy-detail-item">
            <span className="kdy-detail-label">Entry Fee</span>
            <span className="kdy-detail-value">{tournament.entry_fee}</span>
          </div>
          <div className="kdy-detail-item">
            <span className="kdy-detail-label">Prize Pool</span>
            <span className="kdy-detail-value">{tournament.prize_pool}</span>
          </div>
          <div className="kdy-detail-item">
            <span className="kdy-detail-label">Team Size</span>
            <span className="kdy-detail-value">
              {tournament.players_per_team} Players (+1 Optional Sub)
            </span>
          </div>
        </div>

        <div className="kdy-rules-box">
          <strong>Rules Summary</strong>
          <p>{tournament.rules_summary}</p>
        </div>

        <div className="kdy-progress-wrap">
          <div className="kdy-progress-header">
            <span>Registration Capacity</span>
            <strong>
              {registeredCount} / {maxTeams} Teams
            </strong>
          </div>
          <div className="kdy-progress-track">
            <div
              className={`kdy-progress-fill ${isFull || isClosed ? 'is-full' : ''}`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <div className="kdy-actions-row">
          <button
            type="button"
            className="kdy-btn-gold"
            disabled={isFull || isClosed}
            onClick={onRegisterClick}
          >
            {registerLabel}
          </button>
          <button
            type="button"
            className="kdy-btn-outline"
            onClick={onViewTeamsClick}
          >
            View Registered Teams ({registeredCount}/{maxTeams})
          </button>
        </div>
      </div>
    </div>
  );
}
