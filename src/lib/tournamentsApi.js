const TOURNAMENT_POSTERS = {
  'kdy-admin-trial-cup': '/admin_trial_cup_poster.png',
};

export function getTournamentPoster(tournament) {
  if (!tournament) return null;
  return tournament.poster_url || TOURNAMENT_POSTERS[tournament.slug] || null;
}

export class ApiError extends Error {
  constructor(message, status = 500, fieldErrors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function parseJsonResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new ApiError(
      "API endpoint unavailable. Run locally with 'npx wrangler dev' or test on the deployed Cloudflare URL.",
      response.status || 503
    );
  }

  const data = await response.json();
  if (!response.ok) {
    throw new ApiError(
      data?.error || `Request failed with status ${response.status}.`,
      response.status,
      data?.fieldErrors || null
    );
  }

  return data;
}

export async function fetchTournaments({ signal } = {}) {
  const response = await fetch('/api/tournaments', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  return parseJsonResponse(response);
}

export async function fetchTournament(slug, { signal } = {}) {
  const response = await fetch(`/api/tournaments/${encodeURIComponent(slug)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  return parseJsonResponse(response);
}

export async function fetchTournamentTeams(slug, { signal } = {}) {
  const response = await fetch(
    `/api/tournaments/${encodeURIComponent(slug)}/teams`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    }
  );
  return parseJsonResponse(response);
}

export async function registerTeam(slug, payload) {
  const response = await fetch(
    `/api/tournaments/${encodeURIComponent(slug)}/register`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );
  return parseJsonResponse(response);
}

const istFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

export function formatUtcToIst(value) {
  if (!value || typeof value !== 'string') return '—';
  const normalized = value.includes('T')
    ? value
    : `${value.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return `${istFormatter.format(date)} IST`;
}
