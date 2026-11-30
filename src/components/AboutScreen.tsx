import { BookmarkCheck, ClipboardList, ExternalLink, RotateCcw, Save, Trash2 } from 'lucide-react';
import { SCHEME_FORMS } from '../lib/formParsers';
import { getKeyModeStatus } from '../lib/adapters/speech';
import { useAppStore } from '../state/store';

export default function AboutScreen() {
  const { state, dispatch } = useAppStore();
  const keyStatus = getKeyModeStatus();

  return (
    <section aria-label="About and Sources" className="flex-1 flex flex-col gap-4 pb-8">
      {/* Concept */}
      <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-2.5">
        <h2 className="text-xl font-extrabold">About Voice Scheme Saathi</h2>
        <p className="text-sm font-bold text-[var(--accent)]">
          Theme: Public infrastructure and civic services
        </p>
        <p className="text-base text-[var(--text-muted)]">
          <strong>Problem:</strong> Eligible citizens (widows, elderly people, small farmers) lose
          benefits when applications are rejected for mismatched names, missing documents, or form
          errors. Portals require reading and typing.
        </p>
        <p className="text-base text-[var(--text-muted)]">
          <strong>Solution &amp; Why Voice:</strong> Speaking in Hindi, Kannada, or English is the
          most natural interface. Saathi finds matching schemes, fills application sheets by voice,
          checks documents offline, previews every line, and prepares a shareable checklist.
        </p>
        <p className="text-base font-extrabold">
          Saathi prepares applications. It does not submit them to the government.
        </p>
      </div>

      {/* Privacy & Save Controls */}
      <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-3">
        <h3 className="text-lg font-extrabold">Privacy &amp; Developer Info</h3>
        <div className="space-y-1 text-sm text-[var(--text-muted)]">
          <p>• Nothing leaves your phone.</p>
          <p>• Nothing is stored after this session unless you tap Save below.</p>
          <p>• Mode: {keyStatus.label}</p>
          <p>• Dictation: Wispr Flow &amp; OS voice keyboards work directly via system dictation into text boxes (no proprietary Wispr API connection inside the app).</p>
          <p>• SMS gateway key: {keyStatus.hasSMS ? 'Configured' : 'Key not set (uses sms: link / WhatsApp)'}</p>
          <p>• Active speech language code: <code>{state.language}</code></p>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => dispatch({ type: 'SAVE_SESSION' })}
            className="min-h-[48px] rounded-2xl bg-[var(--success)] text-white px-4 py-2 font-bold text-base inline-flex items-center gap-2"
          >
            {state.hasSavedSession ? (
              <BookmarkCheck className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Save className="w-5 h-5" aria-hidden="true" />
            )}
            <span>{state.saveBannerMessage || 'Save session on this phone'}</span>
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: 'OPEN_SUBSCREEN', screen: 'applications' })}
            className="min-h-[48px] rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] px-4 py-2 font-bold text-base inline-flex items-center gap-2"
          >
            <ClipboardList className="w-5 h-5" aria-hidden="true" />
            <span>My applications ({state.trackedApplications.length})</span>
          </button>

          {state.hasSavedSession && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'CLEAR_SAVED_SESSION' })}
              className="min-h-[48px] rounded-2xl bg-[var(--danger-soft)] text-[var(--danger-text)] px-4 py-2 font-bold text-base inline-flex items-center gap-2"
            >
              <Trash2 className="w-5 h-5" aria-hidden="true" />
              <span>Clear saved</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => dispatch({ type: 'RESET_ALL' })}
            className="min-h-[48px] rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] px-4 py-2 font-bold text-base inline-flex items-center gap-2"
          >
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            <span>Start over</span>
          </button>
        </div>
      </div>

      {/* Official Sources & Last-Checked Dates */}
      <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-3">
        <h3 className="text-lg font-extrabold">Official Sources</h3>
        <p className="text-sm text-[var(--text-muted)]">
          Fields modeled on official applications; verify final rules at the portal.
        </p>

        <ul className="space-y-2">
          {SCHEME_FORMS.map((f) => (
            <li
              key={f.scheme_id}
              className="rounded-2xl bg-[var(--surface-soft)] border border-[var(--border)] p-3 flex items-center justify-between gap-2"
            >
              <div>
                <p className="font-bold text-sm">{f.sheet_title[state.language]}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Checked: {f.last_checked_date} · Wait confidence: {f.typical_wait.confidence}
                </p>
              </div>
              <a
                href={f.source_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm font-bold text-[var(--accent)] hover:underline shrink-0"
              >
                <span>Portal</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
