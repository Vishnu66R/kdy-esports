import { useEffect, useState } from 'react';
import { ApiError, getTournamentPoster, registerTeam } from '../../lib/tournamentsApi';

const TAG_REGEX = /^[A-Z0-9]+$/;
const UID_REGEX = /^\d{6,15}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function normalizePhone(raw) {
  let digits = raw.trim().replace(/[\s\-()]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

function validateForm(form) {
  const errors = {};

  const teamName = form.team_name.trim().replace(/\s+/g, ' ');
  if (teamName.length < 2 || teamName.length > 30) {
    errors.team_name = 'Team name must be 2–30 characters.';
  }

  const teamTag = form.team_tag.trim().replace(/\s+/g, '').toUpperCase();
  if (teamTag.length < 2 || teamTag.length > 5 || !TAG_REGEX.test(teamTag)) {
    errors.team_tag = 'Team tag must be 2–5 alphanumeric characters.';
  }

  const iglName = form.igl_name.trim();
  if (iglName.length < 2 || iglName.length > 50) {
    errors.igl_name = 'IGL full name must be 2–50 characters.';
  }

  const iglIgn = form.igl_ign.trim();
  if (iglIgn.length < 2 || iglIgn.length > 24) {
    errors.igl_ign = 'IGL IGN must be 2–24 characters.';
  }

  const iglUid = form.igl_uid.trim();
  if (!UID_REGEX.test(iglUid)) {
    errors.igl_uid = 'IGL UID must be 6–15 digits only.';
  }

  const phone = normalizePhone(form.phone_number);
  if (!PHONE_REGEX.test(phone)) {
    errors.phone_number = 'Enter a valid 10-digit Indian mobile number.';
  }

  const email = form.email.trim().toLowerCase();
  if (!email || email.length > 100 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  const discord = form.igl_discord.trim();
  if (discord && (discord.length < 2 || discord.length > 37)) {
    errors.igl_discord = 'Discord ID must be 2–37 characters.';
  }

  const p2Name = form.player2_name.trim();
  if (p2Name && (p2Name.length < 2 || p2Name.length > 50)) {
    errors.player2_name = 'Player 2 full name must be 2–50 characters.';
  }

  const p2Ign = form.player2_ign.trim();
  if (p2Ign.length < 2 || p2Ign.length > 24) {
    errors.player2_ign = 'Player 2 IGN must be 2–24 characters.';
  }

  const p2Uid = form.player2_uid.trim();
  if (!UID_REGEX.test(p2Uid)) {
    errors.player2_uid = 'Player 2 UID must be 6–15 digits only.';
  }

  const subIgn = form.sub_ign.trim();
  const subUid = form.sub_uid.trim();
  if (subIgn || subUid) {
    if (!subIgn || !subUid) {
      const msg = 'Provide both substitute IGN and UID, or leave both blank.';
      if (!subIgn) errors.sub_ign = msg;
      if (!subUid) errors.sub_uid = msg;
    } else {
      if (subIgn.length < 2 || subIgn.length > 24) {
        errors.sub_ign = 'Substitute IGN must be 2–24 characters.';
      }
      if (!UID_REGEX.test(subUid)) {
        errors.sub_uid = 'Substitute UID must be 6–15 digits only.';
      }
    }
  }

  if (!errors.igl_uid && !errors.player2_uid && iglUid === p2Uid) {
    errors.player2_uid = 'Player 2 UID cannot match IGL UID.';
  }

  if (subUid && !errors.sub_uid && (subUid === iglUid || subUid === p2Uid)) {
    errors.sub_uid = 'Substitute UID cannot match IGL or Player 2 UID.';
  }

  if (!form.terms_accepted) {
    errors.terms_accepted = 'You must agree to the tournament rules.';
  }

  return errors;
}

export default function RegistrationFormModal({
  tournament,
  onClose,
  onSuccess,
  onViewTeams,
}) {
  const [form, setForm] = useState({
    team_name: '',
    team_tag: '',
    igl_name: '',
    igl_ign: '',
    igl_uid: '',
    phone_number: '',
    email: '',
    igl_discord: '',
    player2_name: '',
    player2_ign: '',
    player2_uid: '',
    sub_ign: '',
    sub_uid: '',
    terms_accepted: false,
  });

  const [showSub, setShowSub] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, submitting]);

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const errors = validateForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setApiError('Please fix the highlighted fields before submitting.');
      return;
    }

    setSubmitting(true);
    setApiError('');
    setFieldErrors({});

    try {
      const payload = {
        ...form,
        team_tag: form.team_tag.trim().replace(/\s+/g, '').toUpperCase(),
      };
      const result = await registerTeam(tournament.slug, payload);
      setConfirmation(result.registration);
      onSuccess?.();
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setApiError(err?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!confirmation?.reg_code) return;
    try {
      await navigator.clipboard.writeText(confirmation.reg_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const posterUrl = getTournamentPoster(tournament);

  return (
    <div
      className="kdy-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kdy-reg-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="kdy-modal">
        <div className="kdy-modal-header">
          <div>
            <span className="kdy-pill kdy-pill-trial" style={{ marginBottom: '0.45rem' }}>
              {tournament.name}
            </span>
            <h3 id="kdy-reg-title" className="kdy-modal-title">
              {confirmation ? 'Registration Confirmed' : 'Team Registration'}
            </h3>
          </div>
          <button
            type="button"
            className="kdy-close-btn"
            aria-label="Close registration modal"
            disabled={submitting}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {confirmation ? (
          <div className="kdy-confirm-card">
            <span className="kdy-pill kdy-pill-open" style={{ marginBottom: '0.75rem' }}>
              SLOT CONFIRMED
            </span>
            <h4 style={{ fontFamily: '"Chakra Petch", Arial, sans-serif', fontSize: '1.35rem' }}>
              {confirmation.team_name} [{confirmation.team_tag}]
            </h4>
            <p style={{ color: '#a1a1aa', marginTop: '0.35rem', fontSize: '0.92rem' }}>
              Save or screenshot your registration code for check-in.
            </p>

            <div className="kdy-reg-code-box">
              <span className="kdy-reg-code">{confirmation.reg_code}</span>
              <button
                type="button"
                className="kdy-btn-outline kdy-btn-sm"
                style={{ flex: 'none' }}
                onClick={handleCopyCode}
              >
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
            </div>

            <div className="kdy-details-grid" style={{ textAlign: 'left', marginTop: '0.75rem' }}>
              <div className="kdy-detail-item">
                <span className="kdy-detail-label">IGL (Player 1)</span>
                <span className="kdy-detail-value">{confirmation.igl_ign}</span>
              </div>
              <div className="kdy-detail-item">
                <span className="kdy-detail-label">Teammate (Player 2)</span>
                <span className="kdy-detail-value">{confirmation.player2_ign}</span>
              </div>
              {confirmation.sub_ign && (
                <div className="kdy-detail-item">
                  <span className="kdy-detail-label">Substitute</span>
                  <span className="kdy-detail-value">{confirmation.sub_ign}</span>
                </div>
              )}
            </div>

            <div className="kdy-actions-row">
              <button type="button" className="kdy-btn-gold" onClick={onViewTeams}>
                View Registered Teams
              </button>
              <button type="button" className="kdy-btn-outline" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            {posterUrl && (
              <div className="kdy-modal-poster-wrap kdy-modal-poster-compact">
                <img
                  src={posterUrl}
                  alt={`${tournament.name} poster`}
                  className="kdy-modal-poster"
                />
              </div>
            )}

            {apiError && (
              <div className="kdy-form-banner-error" role="alert">
                {apiError}
              </div>
            )}

            {/* Team Details */}
            <div className="kdy-form-section">
              <div className="kdy-form-section-title">Team Details</div>
              <div className="kdy-field-grid">
                <div className="kdy-field">
                  <label htmlFor="team_name">Team Name *</label>
                  <input
                    id="team_name"
                    type="text"
                    maxLength={30}
                    placeholder="e.g. KDY Phantoms"
                    value={form.team_name}
                    onChange={(e) => updateField('team_name', e.target.value)}
                    className={fieldErrors.team_name ? 'has-error' : ''}
                  />
                  {fieldErrors.team_name && (
                    <span className="kdy-field-error">{fieldErrors.team_name}</span>
                  )}
                </div>

                <div className="kdy-field">
                  <label htmlFor="team_tag">Team Tag * (2–5 chars)</label>
                  <input
                    id="team_tag"
                    type="text"
                    maxLength={5}
                    placeholder="e.g. KDY"
                    value={form.team_tag}
                    onChange={(e) =>
                      updateField('team_tag', e.target.value.toUpperCase())
                    }
                    className={fieldErrors.team_tag ? 'has-error' : ''}
                  />
                  {fieldErrors.team_tag && (
                    <span className="kdy-field-error">{fieldErrors.team_tag}</span>
                  )}
                </div>
              </div>
            </div>

            {/* IGL (Player 1) Details */}
            <div className="kdy-form-section">
              <div className="kdy-form-section-title">IGL (Player 1) Details</div>
              <div className="kdy-field-grid">
                <div className="kdy-field">
                  <label htmlFor="igl_name">IGL Full Name *</label>
                  <input
                    id="igl_name"
                    type="text"
                    maxLength={50}
                    placeholder="Full name"
                    value={form.igl_name}
                    onChange={(e) => updateField('igl_name', e.target.value)}
                    className={fieldErrors.igl_name ? 'has-error' : ''}
                  />
                  {fieldErrors.igl_name && (
                    <span className="kdy-field-error">{fieldErrors.igl_name}</span>
                  )}
                </div>

                <div className="kdy-field">
                  <label htmlFor="igl_ign">IGL In-Game Name (IGN) *</label>
                  <input
                    id="igl_ign"
                    type="text"
                    maxLength={24}
                    placeholder="In-game name"
                    value={form.igl_ign}
                    onChange={(e) => updateField('igl_ign', e.target.value)}
                    className={fieldErrors.igl_ign ? 'has-error' : ''}
                  />
                  {fieldErrors.igl_ign && (
                    <span className="kdy-field-error">{fieldErrors.igl_ign}</span>
                  )}
                </div>

                <div className="kdy-field">
                  <label htmlFor="igl_uid">IGL UID * (Digits only)</label>
                  <input
                    id="igl_uid"
                    type="text"
                    inputMode="numeric"
                    maxLength={15}
                    placeholder="e.g. 5123456789"
                    value={form.igl_uid}
                    onChange={(e) => updateField('igl_uid', e.target.value)}
                    className={fieldErrors.igl_uid ? 'has-error' : ''}
                  />
                  {fieldErrors.igl_uid && (
                    <span className="kdy-field-error">{fieldErrors.igl_uid}</span>
                  )}
                </div>

                <div className="kdy-field">
                  <label htmlFor="phone_number">Phone Number * (Indian 10-digit)</label>
                  <input
                    id="phone_number"
                    type="tel"
                    placeholder="e.g. 9876543210"
                    value={form.phone_number}
                    onChange={(e) => updateField('phone_number', e.target.value)}
                    className={fieldErrors.phone_number ? 'has-error' : ''}
                  />
                  {fieldErrors.phone_number && (
                    <span className="kdy-field-error">{fieldErrors.phone_number}</span>
                  )}
                </div>

                <div className="kdy-field">
                  <label htmlFor="email">Email *</label>
                  <input
                    id="email"
                    type="email"
                    maxLength={100}
                    placeholder="captain@example.com"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    className={fieldErrors.email ? 'has-error' : ''}
                  />
                  {fieldErrors.email && (
                    <span className="kdy-field-error">{fieldErrors.email}</span>
                  )}
                </div>

                <div className="kdy-field">
                  <label htmlFor="igl_discord">Discord ID (Optional)</label>
                  <input
                    id="igl_discord"
                    type="text"
                    maxLength={37}
                    placeholder="username"
                    value={form.igl_discord}
                    onChange={(e) => updateField('igl_discord', e.target.value)}
                    className={fieldErrors.igl_discord ? 'has-error' : ''}
                  />
                  {fieldErrors.igl_discord && (
                    <span className="kdy-field-error">{fieldErrors.igl_discord}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Teammate (Player 2) Details */}
            <div className="kdy-form-section">
              <div className="kdy-form-section-title">Teammate (Player 2) Details</div>
              <div className="kdy-field-grid">
                <div className="kdy-field">
                  <label htmlFor="player2_name">Player 2 Full Name (Optional)</label>
                  <input
                    id="player2_name"
                    type="text"
                    maxLength={50}
                    placeholder="Full name"
                    value={form.player2_name}
                    onChange={(e) => updateField('player2_name', e.target.value)}
                    className={fieldErrors.player2_name ? 'has-error' : ''}
                  />
                  {fieldErrors.player2_name && (
                    <span className="kdy-field-error">{fieldErrors.player2_name}</span>
                  )}
                </div>

                <div className="kdy-field">
                  <label htmlFor="player2_ign">Player 2 IGN *</label>
                  <input
                    id="player2_ign"
                    type="text"
                    maxLength={24}
                    placeholder="In-game name"
                    value={form.player2_ign}
                    onChange={(e) => updateField('player2_ign', e.target.value)}
                    className={fieldErrors.player2_ign ? 'has-error' : ''}
                  />
                  {fieldErrors.player2_ign && (
                    <span className="kdy-field-error">{fieldErrors.player2_ign}</span>
                  )}
                </div>

                <div className="kdy-field">
                  <label htmlFor="player2_uid">Player 2 UID * (Digits only)</label>
                  <input
                    id="player2_uid"
                    type="text"
                    inputMode="numeric"
                    maxLength={15}
                    placeholder="e.g. 5987654321"
                    value={form.player2_uid}
                    onChange={(e) => updateField('player2_uid', e.target.value)}
                    className={fieldErrors.player2_uid ? 'has-error' : ''}
                  />
                  {fieldErrors.player2_uid && (
                    <span className="kdy-field-error">{fieldErrors.player2_uid}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Optional Substitute */}
            <div className="kdy-form-section">
              <button
                type="button"
                className="kdy-sub-toggle"
                aria-expanded={showSub}
                onClick={() => setShowSub((prev) => !prev)}
              >
                <span>Add Optional Substitute</span>
                <span>{showSub ? '−' : '+'}</span>
              </button>

              {showSub && (
                <div className="kdy-field-grid" style={{ marginTop: '0.85rem' }}>
                  <div className="kdy-field">
                    <label htmlFor="sub_ign">Sub IGN</label>
                    <input
                      id="sub_ign"
                      type="text"
                      maxLength={24}
                      placeholder="Substitute IGN"
                      value={form.sub_ign}
                      onChange={(e) => updateField('sub_ign', e.target.value)}
                      className={fieldErrors.sub_ign ? 'has-error' : ''}
                    />
                    {fieldErrors.sub_ign && (
                      <span className="kdy-field-error">{fieldErrors.sub_ign}</span>
                    )}
                  </div>

                  <div className="kdy-field">
                    <label htmlFor="sub_uid">Sub UID</label>
                    <input
                      id="sub_uid"
                      type="text"
                      inputMode="numeric"
                      maxLength={15}
                      placeholder="Substitute UID"
                      value={form.sub_uid}
                      onChange={(e) => updateField('sub_uid', e.target.value)}
                      className={fieldErrors.sub_uid ? 'has-error' : ''}
                    />
                    {fieldErrors.sub_uid && (
                      <span className="kdy-field-error">{fieldErrors.sub_uid}</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Agreement */}
            <div className="kdy-form-section">
              <label className="kdy-checkbox-row">
                <input
                  type="checkbox"
                  checked={form.terms_accepted}
                  onChange={(e) => updateField('terms_accepted', e.target.checked)}
                />
                <span>
                  I confirm all details are accurate and our team agrees to the tournament
                  rules. *
                </span>
              </label>
              {fieldErrors.terms_accepted && (
                <div className="kdy-field-error" style={{ marginTop: '0.4rem' }}>
                  {fieldErrors.terms_accepted}
                </div>
              )}
            </div>

            <div className="kdy-actions-row">
              <button type="submit" className="kdy-btn-gold" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="kdy-spinner" aria-hidden="true" />
                    Submitting...
                  </>
                ) : (
                  'Submit Registration'
                )}
              </button>
              <button
                type="button"
                className="kdy-btn-outline"
                disabled={submitting}
                onClick={onClose}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
