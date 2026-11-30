import { Volume2 } from 'lucide-react';
import { NATIVE_LANGUAGE_BUTTONS } from '../i18n/strings';
import { getVoicesForLanguage, speakText, VOICE_PACKS } from '../lib/adapters/speech';
import { useAppStore } from '../state/store';
import type { LanguageCode, ThemeId, VoicePackId, VoicePreset } from '../types';

const THEME_OPTIONS: Array<{
  id: ThemeId;
  label: string;
  bg: string;
  accent: string;
}> = [
  { id: 'sunrise', label: 'Sunrise', bg: '#f7f4ee', accent: '#d9480f' },
  { id: 'harvest', label: 'Harvest', bg: '#f3f6f0', accent: '#0f5c5c' },
  { id: 'night', label: 'Night', bg: '#0f1318', accent: '#f97316' },
  { id: 'high_contrast', label: 'High Contrast', bg: '#ffffff', accent: '#000000' }
];

const VOICE_PRESETS: Array<{ id: VoicePreset; label: string }> = [
  { id: 'slow', label: 'Slow & clear' },
  { id: 'normal', label: 'Normal' },
  { id: 'friendly', label: 'Friendly' }
];

export default function SettingsScreen() {
  const { state, dispatch } = useAppStore();
  const voices = getVoicesForLanguage(state.language);

  function previewVoice(voiceName?: string, preset?: VoicePreset, voicePack?: VoicePackId) {
    const sample =
      state.language === 'hi-IN'
        ? 'नमस्ते, मैं साथी हूँ। आपकी आवाज़ तैयार है।'
        : state.language === 'kn-IN'
          ? 'ನಮಸ್ತೆ, ನಾನು ಸಾಥಿ. ನಿಮ್ಮ ಧ್ವನಿ ಸಿದ್ಧವಾಗಿದೆ.'
          : 'Namaste, I am Saathi. This is how my voice sounds.';
    speakText({
      text: sample,
      language: state.language,
      muted: false,
      voiceName: voiceName ?? state.voiceName,
      preset: preset ?? state.voicePreset,
      voicePack: voicePack ?? state.voicePack
    });
  }

  return (
    <section aria-label="Settings" className="flex-1 flex flex-col gap-4 pb-8">
      {/* Language */}
      <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-3">
        <h2 className="text-lg font-extrabold">
          {state.language === 'hi-IN' ? 'भाषा' : state.language === 'kn-IN' ? 'ಭಾಷೆ' : 'Language'}
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {NATIVE_LANGUAGE_BUTTONS.map((btn) => (
            <button
              key={btn.code}
              type="button"
              onClick={() => dispatch({ type: 'SET_LANGUAGE', language: btn.code as LanguageCode })}
              className={`min-h-[52px] rounded-2xl border-2 font-extrabold text-base ${
                state.language === btn.code
                  ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                  : 'bg-[var(--surface-soft)] text-[var(--text)] border-[var(--border)]'
              }`}
            >
              {btn.nativeLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Theme Picker with Small Previews */}
      <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-3">
        <h2 className="text-lg font-extrabold">
          {state.language === 'hi-IN' ? 'रंग और थीम' : state.language === 'kn-IN' ? 'ಥೀಮ್' : 'Theme'}
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {THEME_OPTIONS.map((th) => {
            const active = state.theme === th.id;
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => dispatch({ type: 'UPDATE_SETTINGS', patch: { theme: th.id } })}
                className={`min-h-[56px] rounded-2xl border-2 px-3.5 py-2.5 flex items-center gap-3 font-bold text-base ${
                  active ? 'border-[var(--accent)]' : 'border-[var(--border)]'
                }`}
              >
                <span
                  className="w-7 h-7 rounded-full border border-stone-400 shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: th.bg }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: th.accent }}
                  />
                </span>
                <span>{th.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Voice Picker & Presets */}
      <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">
            {state.language === 'hi-IN'
              ? 'साथी की आवाज़'
              : state.language === 'kn-IN'
                ? 'ಸಾಥಿಯ ಧ್ವನಿ'
                : 'Saathi Voice'}
          </h2>
          <button
            type="button"
            onClick={() => previewVoice()}
            className="min-h-[44px] rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)] px-3.5 py-1.5 font-bold text-sm inline-flex items-center gap-1.5"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>
              {state.language === 'hi-IN'
                ? 'सुनकर देखें'
                : state.language === 'kn-IN'
                  ? 'ಕೇಳಿ ನೋಡಿ'
                  : 'Preview'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {VOICE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                dispatch({ type: 'UPDATE_SETTINGS', patch: { voicePreset: p.id } });
                previewVoice(state.voiceName, p.id, state.voicePack);
              }}
              className={`min-h-[48px] rounded-2xl border px-2 text-sm font-bold ${
                state.voicePreset === p.id
                  ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                  : 'bg-[var(--surface-soft)] border-[var(--border)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Multiple Regional Voice Packs */}
        <div className="space-y-2 pt-2">
          <p className="text-sm font-extrabold uppercase tracking-wider text-[var(--civic)]">
            {state.language === 'hi-IN'
              ? 'क्षेत्रीय आवाज़ पैक (6)'
              : state.language === 'kn-IN'
                ? 'ಪ್ರಾದೇಶಿಕ ಧ್ವನಿ ಪ್ಯಾಕ್‌ಗಳು (6)'
                : 'Regional & Role Voice Packs (6)'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {VOICE_PACKS.map((pack) => {
              const activePack = (state.voicePack || 'saathi_warm') === pack.id;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => {
                    dispatch({
                      type: 'UPDATE_SETTINGS',
                      patch: { voicePack: pack.id, voiceName: '' }
                    });
                    previewVoice('', state.voicePreset, pack.id);
                  }}
                  className={`min-h-[60px] rounded-2xl border-2 px-3.5 py-2.5 text-left flex items-center justify-between gap-2 ${
                    activePack
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-soft-text)]'
                      : 'bg-[var(--surface-soft)] border-[var(--border)] text-[var(--text)]'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="font-extrabold text-base block">{pack.label}</span>
                    <span className="text-xs opacity-80 block truncate">{pack.description}</span>
                  </div>
                  <span className="shrink-0 rounded-full bg-[var(--surface)] border border-[var(--border)] px-2.5 py-0.5 text-xs font-extrabold">
                    {pack.regionTag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {voices.length > 0 ? (
          <select
            value={state.voiceName}
            onChange={(e) => {
              const name = e.target.value;
              dispatch({ type: 'UPDATE_SETTINGS', patch: { voiceName: name } });
              previewVoice(name);
            }}
            aria-label="Choose voice"
            className="w-full min-h-[48px] rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] px-3 text-base font-semibold"
          >
            <option value="">Default device voice</option>
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">
            No spoken voice pack installed for this language on this browser — Saathi will show large clear text.
          </p>
        )}
      </div>

      {/* Accessibility, Sound, Haptics, Helper Mode */}
      <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-2.5">
        <h2 className="text-lg font-extrabold">Comfort &amp; Help</h2>

        <div className="flex items-center justify-between py-1">
          <span className="font-bold text-base">Large text</span>
          <button
            type="button"
            onClick={() =>
              dispatch({
                type: 'UPDATE_SETTINGS',
                patch: { textSize: state.textSize === 'large' ? 'normal' : 'large' }
              })
            }
            className="min-h-[44px] rounded-full px-4 font-bold text-sm bg-[var(--surface-soft)] border border-[var(--border)]"
          >
            {state.textSize === 'large' ? 'Large (On)' : 'Normal'}
          </button>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="font-bold text-base">Vibration feedback</span>
          <button
            type="button"
            onClick={() =>
              dispatch({
                type: 'UPDATE_SETTINGS',
                patch: { hapticsEnabled: !state.hapticsEnabled }
              })
            }
            className="min-h-[44px] rounded-full px-4 font-bold text-sm bg-[var(--surface-soft)] border border-[var(--border)]"
          >
            {state.hapticsEnabled ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="font-bold text-base">Soft sound cues</span>
          <button
            type="button"
            onClick={() =>
              dispatch({
                type: 'UPDATE_SETTINGS',
                patch: { soundCues: !state.soundCues }
              })
            }
            className="min-h-[44px] rounded-full px-4 font-bold text-sm bg-[var(--surface-soft)] border border-[var(--border)]"
          >
            {state.soundCues ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="font-bold text-base">Helper mode (keyboard / dictation)</span>
          <button
            type="button"
            onClick={() => dispatch({ type: 'TOGGLE_HELPER_MODE' })}
            className="min-h-[44px] rounded-full px-4 font-bold text-sm bg-[var(--surface-soft)] border border-[var(--border)]"
          >
            {state.helperMode ? 'On' : 'Off'}
          </button>
        </div>
      </div>
    </section>
  );
}
