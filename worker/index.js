const SLUG_REGEX = /^[a-z0-9-]+$/;
const TAG_REGEX = /^[A-Z0-9]+$/;
const UID_REGEX = /^\d{6,15}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY_BYTES = 16384;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Pragma: 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function clean(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function normalizePhone(raw) {
  let digits = clean(raw).replace(/[\s\-()]/g, '');
  if (digits.startsWith('+91')) {
    digits = digits.slice(3);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

function generateRegCode(slug) {
  const randomPart = crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
  const prefix =
    slug === 'kdy-admin-trial-cup'
      ? 'KDY-TC-'
      : `KDY-${slug.slice(0, 2).toUpperCase()}-`;
  return `${prefix}${randomPart}`;
}

function validateRegistrationPayload(body) {
  const fieldErrors = {};

  const teamName = clean(body.team_name).replace(/\s+/g, ' ');
  if (teamName.length < 2 || teamName.length > 30) {
    fieldErrors.team_name = 'Team name must be between 2 and 30 characters.';
  }

  const teamTag = clean(body.team_tag).replace(/\s+/g, '').toUpperCase();
  if (teamTag.length < 2 || teamTag.length > 5 || !TAG_REGEX.test(teamTag)) {
    fieldErrors.team_tag = 'Team tag must be 2–5 alphanumeric characters (A–Z, 0–9).';
  }

  const iglName = clean(body.igl_name);
  if (iglName.length < 2 || iglName.length > 50) {
    fieldErrors.igl_name = 'IGL full name must be between 2 and 50 characters.';
  }

  const iglIgn = clean(body.igl_ign);
  if (iglIgn.length < 2 || iglIgn.length > 24) {
    fieldErrors.igl_ign = 'IGL IGN must be between 2 and 24 characters.';
  }

  const iglUid = clean(body.igl_uid);
  if (!UID_REGEX.test(iglUid)) {
    fieldErrors.igl_uid = 'IGL UID must be 6–15 digits.';
  }

  const phoneNumber = normalizePhone(body.phone_number);
  if (!PHONE_REGEX.test(phoneNumber)) {
    fieldErrors.phone_number = 'Enter a valid 10-digit Indian mobile number.';
  }

  const email = clean(body.email).toLowerCase();
  if (!email || email.length > 100 || !EMAIL_REGEX.test(email)) {
    fieldErrors.email = 'Enter a valid email address (max 100 characters).';
  }

  const rawDiscord = clean(body.igl_discord);
  let iglDiscord = null;
  if (rawDiscord) {
    if (rawDiscord.length < 2 || rawDiscord.length > 37) {
      fieldErrors.igl_discord = 'Discord ID must be between 2 and 37 characters.';
    } else {
      iglDiscord = rawDiscord;
    }
  }

  const rawP2Name = clean(body.player2_name);
  let player2Name = null;
  if (rawP2Name) {
    if (rawP2Name.length < 2 || rawP2Name.length > 50) {
      fieldErrors.player2_name = 'Player 2 full name must be between 2 and 50 characters.';
    } else {
      player2Name = rawP2Name;
    }
  }

  const player2Ign = clean(body.player2_ign);
  if (player2Ign.length < 2 || player2Ign.length > 24) {
    fieldErrors.player2_ign = 'Player 2 IGN must be between 2 and 24 characters.';
  }

  const player2Uid = clean(body.player2_uid);
  if (!UID_REGEX.test(player2Uid)) {
    fieldErrors.player2_uid = 'Player 2 UID must be 6–15 digits.';
  }

  const rawSubIgn = clean(body.sub_ign);
  const rawSubUid = clean(body.sub_uid);
  let subIgn = null;
  let subUid = null;

  if (rawSubIgn || rawSubUid) {
    if (!rawSubIgn || !rawSubUid) {
      const msg = 'Provide both substitute IGN and UID, or leave both blank.';
      if (!rawSubIgn) fieldErrors.sub_ign = msg;
      if (!rawSubUid) fieldErrors.sub_uid = msg;
    } else {
      if (rawSubIgn.length < 2 || rawSubIgn.length > 24) {
        fieldErrors.sub_ign = 'Substitute IGN must be between 2 and 24 characters.';
      } else {
        subIgn = rawSubIgn;
      }
      if (!UID_REGEX.test(rawSubUid)) {
        fieldErrors.sub_uid = 'Substitute UID must be 6–15 digits.';
      } else {
        subUid = rawSubUid;
      }
    }
  }

  if (body.terms_accepted !== true) {
    fieldErrors.terms_accepted = 'You must accept the tournament rules to register.';
  }

  if (!fieldErrors.igl_uid && !fieldErrors.player2_uid && iglUid === player2Uid) {
    fieldErrors.player2_uid = 'Player 2 UID must be different from IGL UID.';
  }

  if (subUid && !fieldErrors.sub_uid) {
    if (subUid === iglUid || subUid === player2Uid) {
      fieldErrors.sub_uid = 'Substitute UID must be different from IGL and Player 2 UIDs.';
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstError = Object.values(fieldErrors)[0];
    return { ok: false, error: firstError, fieldErrors };
  }

  return {
    ok: true,
    data: {
      teamName,
      teamTag,
      iglName,
      iglIgn,
      iglUid,
      phoneNumber,
      email,
      iglDiscord,
      player2Name,
      player2Ign,
      player2Uid,
      subIgn,
      subUid,
      termsAccepted: 1,
    },
  };
}

function formatTournamentRow(row) {
  const registeredCount = Number(row.registered_count ?? 0);
  const maxTeams = Number(row.max_teams ?? 0);
  return {
    slug: row.slug,
    name: row.name,
    game: row.game,
    mode: row.mode,
    map_name: row.map_name,
    max_teams: maxTeams,
    players_per_team: Number(row.players_per_team ?? 2),
    entry_fee: row.entry_fee,
    prize_pool: row.prize_pool,
    rules_summary: row.rules_summary,
    status: row.status,
    created_at: row.created_at,
    registered_count: registeredCount,
    slots_left: Math.max(0, maxTeams - registeredCount),
    is_full: registeredCount >= maxTeams,
  };
}

async function handleGetTournaments(env) {
  const { results } = await env.DB.prepare(
    `SELECT
      t.slug, t.name, t.game, t.mode, t.map_name, t.max_teams,
      t.players_per_team, t.entry_fee, t.prize_pool, t.rules_summary,
      t.status, t.created_at,
      (
        SELECT COUNT(*) FROM registrations r
        WHERE r.tournament_slug = t.slug
          AND r.status NOT IN ('cancelled', 'rejected')
      ) AS registered_count
    FROM tournaments t
    ORDER BY t.created_at DESC`
  ).all();

  return json({
    tournaments: (results || []).map(formatTournamentRow),
  });
}

async function handleGetTournament(env, slug) {
  const row = await env.DB.prepare(
    `SELECT
      t.slug, t.name, t.game, t.mode, t.map_name, t.max_teams,
      t.players_per_team, t.entry_fee, t.prize_pool, t.rules_summary,
      t.status, t.created_at,
      (
        SELECT COUNT(*) FROM registrations r
        WHERE r.tournament_slug = t.slug
          AND r.status NOT IN ('cancelled', 'rejected')
      ) AS registered_count
    FROM tournaments t
    WHERE t.slug = ?1`
  )
    .bind(slug)
    .first();

  if (!row) {
    return json({ error: 'Tournament not found.' }, 404);
  }

  return json({
    ...formatTournamentRow(row),
    updated_at: new Date().toISOString(),
  });
}

async function handleGetTournamentTeams(env, slug) {
  const tournament = await env.DB.prepare(
    `SELECT slug, name, status, max_teams
     FROM tournaments
     WHERE slug = ?1`
  )
    .bind(slug)
    .first();

  if (!tournament) {
    return json({ error: 'Tournament not found.' }, 404);
  }

  const { results } = await env.DB.prepare(
    `SELECT id, reg_code, team_name, team_tag, igl_ign, player2_ign, sub_ign, status, registered_at
     FROM registrations
     WHERE tournament_slug = ?1
       AND status NOT IN ('cancelled', 'rejected')
     ORDER BY id ASC`
  )
    .bind(slug)
    .all();

  const teams = results || [];
  const maxTeams = Number(tournament.max_teams ?? 0);
  const registeredCount = teams.length;

  return json({
    tournament_slug: tournament.slug,
    tournament_name: tournament.name,
    status: tournament.status,
    max_teams: maxTeams,
    registered_count: registeredCount,
    slots_left: Math.max(0, maxTeams - registeredCount),
    is_full: registeredCount >= maxTeams,
    updated_at: new Date().toISOString(),
    teams,
  });
}

async function diagnoseRegistrationFailure(env, slug, data) {
  const tournament = await env.DB.prepare(
    `SELECT
      t.slug, t.status, t.max_teams,
      (
        SELECT COUNT(*) FROM registrations r
        WHERE r.tournament_slug = t.slug
          AND r.status NOT IN ('cancelled', 'rejected')
      ) AS registered_count
    FROM tournaments t
    WHERE t.slug = ?1`
  )
    .bind(slug)
    .first();

  if (!tournament) {
    return json({ error: 'Tournament not found.' }, 404);
  }

  if (tournament.status !== 'open') {
    return json({ error: 'Registrations are currently closed for this tournament.' }, 409);
  }

  const maxTeams = Number(tournament.max_teams ?? 0);
  const registeredCount = Number(tournament.registered_count ?? 0);
  if (registeredCount >= maxTeams) {
    return json(
      { error: `Registration failed: all ${maxTeams}/${maxTeams} slots are already full.` },
      409
    );
  }

  const conflict = await env.DB.prepare(
    `SELECT
      MAX(CASE WHEN team_name = ?2 COLLATE NOCASE THEN 1 ELSE 0 END) AS dup_team_name,
      MAX(CASE WHEN team_tag = ?3 COLLATE NOCASE THEN 1 ELSE 0 END) AS dup_team_tag,
      MAX(CASE WHEN phone_number = ?4 THEN 1 ELSE 0 END) AS dup_phone,
      MAX(CASE WHEN email = ?5 COLLATE NOCASE THEN 1 ELSE 0 END) AS dup_email,
      MAX(CASE WHEN (
        igl_uid IN (?6, ?7) OR player2_uid IN (?6, ?7) OR sub_uid IN (?6, ?7)
        OR (?8 IS NOT NULL AND (igl_uid = ?8 OR player2_uid = ?8 OR sub_uid = ?8))
      ) THEN 1 ELSE 0 END) AS dup_uid
    FROM registrations
    WHERE tournament_slug = ?1
      AND status NOT IN ('cancelled', 'rejected')`
  )
    .bind(
      slug,
      data.teamName,
      data.teamTag,
      data.phoneNumber,
      data.email,
      data.iglUid,
      data.player2Uid,
      data.subUid
    )
    .first();

  if (conflict?.dup_team_name) {
    return json({ error: 'That team name is already registered for this tournament.' }, 409);
  }
  if (conflict?.dup_team_tag) {
    return json({ error: 'That team tag is already taken in this tournament.' }, 409);
  }
  if (conflict?.dup_phone) {
    return json({ error: 'That phone number is already registered for this tournament.' }, 409);
  }
  if (conflict?.dup_email) {
    return json({ error: 'That email address is already registered for this tournament.' }, 409);
  }
  if (conflict?.dup_uid) {
    return json(
      { error: 'One of the entered player UIDs is already registered on another team.' },
      409
    );
  }

  return json(
    {
      error:
        'Registration could not be completed due to a duplicate entry or full slot limit.',
    },
    409
  );
}

async function handleRegister(request, env, slug) {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return json({ error: 'Content-Type must be application/json.' }, 415);
  }

  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return json({ error: 'Unable to read request body.' }, 400);
  }

  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
    return json({ error: 'Request body exceeds 16 KB limit.' }, 400);
  }

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return json({ error: 'Invalid JSON payload.' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ error: 'Request body must be a JSON object.' }, 400);
  }

  const validation = validateRegistrationPayload(body);
  if (!validation.ok) {
    return json(
      { error: validation.error, fieldErrors: validation.fieldErrors },
      400
    );
  }

  const data = validation.data;

  const insertStatement = `INSERT INTO registrations (
    tournament_slug, reg_code, team_name, team_tag,
    igl_name, igl_ign, igl_uid, phone_number, email, igl_discord,
    player2_name, player2_ign, player2_uid,
    sub_ign, sub_uid, status, terms_accepted
  )
  SELECT
    t.slug, ?2, ?3, ?4,
    ?5, ?6, ?7, ?8, ?9, ?10,
    ?11, ?12, ?13,
    ?14, ?15, 'confirmed', ?16
  FROM tournaments t
  WHERE t.slug = ?1
    AND t.status = 'open'
    AND (
      SELECT COUNT(*) FROM registrations r
      WHERE r.tournament_slug = t.slug
        AND r.status NOT IN ('cancelled', 'rejected')
    ) < t.max_teams
    AND NOT EXISTS (
      SELECT 1 FROM registrations r
      WHERE r.tournament_slug = t.slug
        AND r.status NOT IN ('cancelled', 'rejected')
        AND (
          r.team_name = ?3 COLLATE NOCASE
          OR r.team_tag = ?4 COLLATE NOCASE
          OR r.phone_number = ?8
          OR r.email = ?9 COLLATE NOCASE
          OR r.igl_uid = ?7
          OR r.player2_uid = ?7
          OR r.sub_uid = ?7
          OR r.igl_uid = ?13
          OR r.player2_uid = ?13
          OR r.sub_uid = ?13
          OR (
            ?15 IS NOT NULL AND (
              r.igl_uid = ?15
              OR r.player2_uid = ?15
              OR r.sub_uid = ?15
            )
          )
        )
    )`;

  let regCode = generateRegCode(slug);
  let result;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      result = await env.DB.prepare(insertStatement)
        .bind(
          slug,
          regCode,
          data.teamName,
          data.teamTag,
          data.iglName,
          data.iglIgn,
          data.iglUid,
          data.phoneNumber,
          data.email,
          data.iglDiscord,
          data.player2Name,
          data.player2Ign,
          data.player2Uid,
          data.subIgn,
          data.subUid,
          data.termsAccepted
        )
        .run();
      break;
    } catch (err) {
      const msg = err?.message || '';
      if (attempt === 0 && msg.includes('reg_code')) {
        regCode = generateRegCode(slug);
        continue;
      }
      if (msg.includes('UNIQUE constraint failed')) {
        return diagnoseRegistrationFailure(env, slug, data);
      }
      throw err;
    }
  }

  if (result?.meta?.changes === 1) {
    const [inserted, counts] = await Promise.all([
      env.DB.prepare(
        `SELECT reg_code, team_name, team_tag, igl_ign, player2_ign, sub_ign, status, registered_at
         FROM registrations
         WHERE reg_code = ?1`
      )
        .bind(regCode)
        .first(),
      env.DB.prepare(
        `SELECT
          t.max_teams,
          (
            SELECT COUNT(*) FROM registrations r
            WHERE r.tournament_slug = t.slug
              AND r.status NOT IN ('cancelled', 'rejected')
          ) AS registered_count
        FROM tournaments t
        WHERE t.slug = ?1`
      )
        .bind(slug)
        .first(),
    ]);

    const maxTeams = Number(counts?.max_teams ?? 0);
    const registeredCount = Number(counts?.registered_count ?? 0);

    return json(
      {
        success: true,
        registration: inserted || {
          reg_code: regCode,
          team_name: data.teamName,
          team_tag: data.teamTag,
          igl_ign: data.iglIgn,
          player2_ign: data.player2Ign,
          sub_ign: data.subIgn,
          status: 'confirmed',
          registered_at: new Date().toISOString(),
        },
        registered_count: registeredCount,
        max_teams: maxTeams,
        slots_left: Math.max(0, maxTeams - registeredCount),
        is_full: registeredCount >= maxTeams,
      },
      201
    );
  }

  return diagnoseRegistrationFailure(env, slug, data);
}

async function handleApi(request, env, url) {
  if (!env.DB) {
    return json({ error: 'Database binding (DB) is not configured.' }, 500);
  }

  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (path === '/api/tournaments') {
    if (method !== 'GET') {
      return json({ error: 'Method not allowed.' }, 405);
    }
    return handleGetTournaments(env);
  }

  const singleMatch = path.match(/^\/api\/tournaments\/([^/]+)$/);
  if (singleMatch) {
    const slug = singleMatch[1];
    if (!SLUG_REGEX.test(slug)) {
      return json({ error: 'Invalid tournament slug.' }, 400);
    }
    if (method !== 'GET') {
      return json({ error: 'Method not allowed.' }, 405);
    }
    return handleGetTournament(env, slug);
  }

  const teamsMatch = path.match(/^\/api\/tournaments\/([^/]+)\/teams$/);
  if (teamsMatch) {
    const slug = teamsMatch[1];
    if (!SLUG_REGEX.test(slug)) {
      return json({ error: 'Invalid tournament slug.' }, 400);
    }
    if (method !== 'GET') {
      return json({ error: 'Method not allowed.' }, 405);
    }
    return handleGetTournamentTeams(env, slug);
  }

  const registerMatch = path.match(/^\/api\/tournaments\/([^/]+)\/register$/);
  if (registerMatch) {
    const slug = registerMatch[1];
    if (!SLUG_REGEX.test(slug)) {
      return json({ error: 'Invalid tournament slug.' }, 400);
    }
    if (method !== 'POST') {
      return json({ error: 'Method not allowed.' }, 405);
    }
    return handleRegister(request, env, slug);
  }

  return json({ error: 'API route not found.' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    try {
      return await handleApi(request, env, url);
    } catch (err) {
      console.error(err);
      return json({ error: 'Internal server error. Please try again.' }, 500);
    }
  },
};
