import { CalendarPlus, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { getFormSchemaForScheme } from '../lib/formParsers';
import { buildFollowUpIcs } from '../lib/tracker';
import { useAppStore } from '../state/store';
import type { ApplicationStatus } from '../types';

const STATUS_CHOICES: ApplicationStatus[] = ['prepared', 'applied', 'follow_up', 'done'];

const STATUS_LABELS: Record<ApplicationStatus, Record<'en-IN' | 'hi-IN' | 'kn-IN', string>> = {
  prepared: { 'en-IN': 'Prepared', 'hi-IN': 'तैयार', 'kn-IN': 'ಸಿದ್ಧ' },
  applied: { 'en-IN': 'Applied', 'hi-IN': 'जमा किया', 'kn-IN': 'ಸಲ್ಲಿಸಲಾಗಿದೆ' },
  follow_up: { 'en-IN': 'Follow up', 'hi-IN': 'पता करें', 'kn-IN': 'ಪರಿಶೀಲಿಸಿ' },
  done: { 'en-IN': 'Done', 'hi-IN': 'पूरा हुआ', 'kn-IN': 'ಪೂರ್ಣ' }
};

export default function ApplicationsScreen() {
  const { state, dispatch } = useAppStore();

  function downloadIcs(appId: string, schemeName: string, followUpDate: string, office: string, refCode: string) {
    const form = getFormSchemaForScheme(appId);
    const whatToDo =
      form?.typical_wait.what_to_do_if_delayed[state.language] ||
      'Carry your free receipt to the office.';
    const ics = buildFollowUpIcs({
      schemeName,
      followUpDateIso: followUpDate,
      office,
      saathiRef: refCode,
      whatToDo
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${appId}-followup.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section aria-label="My applications" className="flex-1 flex flex-col gap-4 pb-8">
      <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-2">
        <h2 className="text-xl font-extrabold">
          {state.language === 'hi-IN'
            ? 'मेरे आवेदन'
            : state.language === 'kn-IN'
              ? 'ನನ್ನ ಅರ್ಜಿಗಳು'
              : 'My applications'}
        </h2>
        <p className="text-sm text-[var(--text-muted)]">
          {state.hasSavedSession
            ? 'Saved locally on your phone.'
            : 'Session-only until you tap Save in Settings or About.'}
        </p>
      </div>

      {state.trackedApplications.length === 0 ? (
        <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-6 text-center space-y-3">
          <Clock className="w-10 h-10 mx-auto text-[var(--accent)]" aria-hidden="true" />
          <p className="text-lg font-bold">
            {state.language === 'hi-IN'
              ? 'अभी कोई जमा किया गया आवेदन नहीं जुड़ा है।'
              : state.language === 'kn-IN'
                ? 'ಇನ್ನೂ ಯಾವುದೇ ಸಲ್ಲಿಸಿದ ಅರ್ಜಿಗಳಿಲ್ಲ.'
                : 'No applications tracked yet. Tap "I applied today" on the Take with me screen after submitting.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {state.trackedApplications.map((app) => {
            const form = getFormSchemaForScheme(app.schemeId);
            return (
              <article
                key={app.schemeId}
                className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold">{app.schemeName}</h3>
                    <p className="text-xs font-bold text-[var(--text-muted)]">
                      Saathi ref (not govt ID): {app.saathiRef}
                    </p>
                  </div>
                  {app.status === 'done' && (
                    <CheckCircle2 className="w-6 h-6 text-[var(--success)] shrink-0" />
                  )}
                </div>

                {/* Status Chips Editable by Tap */}
                <div className="flex flex-wrap gap-2">
                  {STATUS_CHOICES.map((st) => {
                    const active = app.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          dispatch({
                            type: 'UPDATE_APPLICATION_STATUS',
                            schemeId: app.schemeId,
                            status: st
                          })
                        }
                        className={`min-h-[44px] rounded-full px-3.5 py-1.5 text-sm font-extrabold border ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                            : 'bg-[var(--surface-soft)] text-[var(--text)] border-[var(--border)]'
                        }`}
                      >
                        {STATUS_LABELS[st][state.language]}
                      </button>
                    );
                  })}
                </div>

                {app.appliedDate && (
                  <div className="rounded-2xl bg-[var(--surface-soft)] p-3 text-sm space-y-1">
                    <p>
                      <strong>Applied:</strong> {app.appliedDate}
                      {app.followUpDate ? ` · Follow up by: ${app.followUpDate}` : ''}
                    </p>
                    <p className="text-[var(--text-muted)]">
                      {form?.typical_wait.range_text[state.language]}
                    </p>
                    <p className="font-semibold">
                      {form?.typical_wait.what_to_do_if_delayed[state.language]}
                    </p>
                  </div>
                )}

                {app.followUpDate && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadIcs(
                        app.schemeId,
                        app.schemeName,
                        app.followUpDate!,
                        app.office,
                        app.saathiRef
                      )
                    }
                    className="min-h-[48px] rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)] px-4 py-2 font-bold text-base inline-flex items-center gap-2"
                  >
                    <CalendarPlus className="w-5 h-5" aria-hidden="true" />
                    <span>Remind me (.ics calendar)</span>
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl bg-[var(--success-soft)] text-[var(--success-text)] px-4 py-3 flex items-center gap-2 font-bold text-sm">
        <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>Applying is free. Do not pay anyone.</span>
      </div>
    </section>
  );
}
