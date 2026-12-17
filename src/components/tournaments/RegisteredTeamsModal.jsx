import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTournamentTeams, formatUtcToIst } from '../../lib/tournamentsApi';

const POLL_INTERVAL_MS = 4000;

export default function RegisteredTeamsModal({
  slug,
  tournamentName,
  onClose,
  onSlotsSync,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initialError, setInitialError] = useState('');
  const [reconnecting, setReconnecting] = useState(false);

  const activeControllerRef = useRef(null);
  const hasDataRef = useRef(false);

  const loadTeams = useCallback(async () => {
    if (activeControllerRef.current) {
      activeControllerRef.current.abort();
    }
    const controller = new AbortController();
    activeControllerRef.current = controller;

    try {
      const result = await fetchTournamentTeams(slug, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      hasDataRef.current = true;
      setData(result);
      setInitialError('');
      setReconnecting(false);
      setLoading(false);

      if (onSlotsSync) {
        onSlotsSync({
          registered_count: result.registered_count,
          max_teams: result.max_teams,
          slots_left: result.slots_left,
          is_full: result.is_full,
          status: result.status,
        });
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      if (hasDataRef.current) {
        setReconnecting(true);
      } else {
        setInitialError(err?.message || 'Failed to load registered teams.');
        setLoading(false);
      }
    }
  }, [slug, onSlotsSync]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    loadTeams();

    const intervalId = setInterval(() => {
      if (!document.hidden) {
        loadTeams();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadTeams();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('keydown', handleKeyDown);
      if (activeControllerRef.current) {
        activeControllerRef.current.abort();
      }
    };
  }, [loadTeams, onClose]);

  const teams = data?.teams || [];
  const maxTeams = data?.max_teams ?? 4;
  const registeredCount = data?.registered_count ?? 0;

  return (
    <div
      className="kdy-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kdy-teams-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kdy-modal kdy-modal-wide">
        <div className="kdy-modal-header">
          <div>
            <span className="kdy-pill kdy-pill-trial" style={{ marginBottom: '0.45rem' }}>
              {data?.tournament_name || tournamentName}
            </span>
            <h3 id="kdy-teams-title" className="kdy-modal-title">
              Registered Teams
            </h3>
          </div>
          <button
            type="button"
            className="kdy-close-btn"
            aria-label="Close teams modal"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="kdy-live-bar">
          <div className="kdy-live-left">
            <span className="kdy-live-badge">
              <span className="kdy-live-dot" aria-hidden="true" />
              LIVE
            </span>
            <strong style={{ color: '#d4af37', fontFamily: '"Chakra Petch", Arial, sans-serif' }}>
              {registeredCount} / {maxTeams} Slots Filled
            </strong>
            {data?.updated_at && (
              <span style={{ color: '#a1a1aa' }}>
                Last updated: {formatUtcToIst(data.updated_at)}
              </span>
            )}
            {reconnecting && (
              <span className="kdy-reconnecting">Reconnecting...</span>
            )}
          </div>

          <button
            type="button"
            className="kdy-btn-outline kdy-btn-sm"
            style={{ flex: 'none' }}
            onClick={loadTeams}
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="kdy-empty-state">Loading live team roster...</div>
        ) : initialError ? (
          <div className="kdy-error-box">
            <div>{initialError}</div>
            <div>
              <button
                type="button"
                className="kdy-btn-crimson kdy-btn-sm"
                onClick={loadTeams}
              >
                Retry
              </button>
            </div>
          </div>
        ) : teams.length === 0 ? (
          <div className="kdy-empty-state">
            No teams registered yet — 0 / {maxTeams} slots filled. Be the first to
            register!
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="kdy-teams-table-wrap">
              <table className="kdy-teams-table">
                <thead>
                  <tr>
                    <th>Slot #</th>
                    <th>Reg Code</th>
                    <th>Team [TAG]</th>
                    <th>IGL IGN</th>
                    <th>Player 2 IGN</th>
                    <th>Sub</th>
                    <th>Status</th>
                    <th>Registered At</th>
                  </tr>
                </thead>
                <tbody>
                  {teams.map((team, idx) => (
                    <tr key={team.id || team.reg_code}>
                      <td>#{idx + 1}</td>
                      <td style={{ fontFamily: '"Chakra Petch", Arial, sans-serif', color: '#d4af37' }}>
                        {team.reg_code}
                      </td>
                      <td>
                        <strong>{team.team_name}</strong>{' '}
                        <span style={{ color: '#d4af37' }}>[{team.team_tag}]</span>
                      </td>
                      <td>{team.igl_ign}</td>
                      <td>{team.player2_ign}</td>
                      <td>{team.sub_ign || '—'}</td>
                      <td>
                        <span className="kdy-pill kdy-pill-open">{team.status}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', color: '#a1a1aa' }}>
                        {formatUtcToIst(team.registered_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="kdy-teams-mobile">
              {teams.map((team, idx) => (
                <div className="kdy-team-mcard" key={team.id || team.reg_code}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.45rem',
                    }}
                  >
                    <strong style={{ fontFamily: '"Chakra Petch", Arial, sans-serif', color: '#d4af37' }}>
                      Slot #{idx + 1} • {team.reg_code}
                    </strong>
                    <span className="kdy-pill kdy-pill-open">{team.status}</span>
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                    {team.team_name}{' '}
                    <span style={{ color: '#d4af37' }}>[{team.team_tag}]</span>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: '#d4d4d8', lineHeight: 1.5 }}>
                    <div>IGL: {team.igl_ign}</div>
                    <div>Player 2: {team.player2_ign}</div>
                    {team.sub_ign && <div>Sub: {team.sub_ign}</div>}
                    <div style={{ color: '#9a9aa6', marginTop: '0.3rem' }}>
                      {formatUtcToIst(team.registered_at)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
