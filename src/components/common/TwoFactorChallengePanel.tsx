'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ShieldCheck, Copy, Check, AlertCircle } from 'lucide-react';

export interface TwoFactorChallengeState {
  setupRequired: boolean;
  manualSecret?: string;
  otpauthUrl?: string;
}

interface Props {
  challenge: TwoFactorChallengeState;
  code: string;
  onCodeChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onBack: () => void;
  loading: boolean;
  error: string;
  dark?: boolean;
}

export function TwoFactorChallengePanel({
  challenge,
  code,
  onCodeChange,
  onSubmit,
  onBack,
  loading,
  error,
  dark = false,
}: Props) {
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    if (challenge.setupRequired && challenge.otpauthUrl) {
      QRCode.toDataURL(challenge.otpauthUrl, { width: 210, margin: 1 })
        .then((u) => {
          if (active) setQrUrl(u);
        })
        .catch(() => {});
    } else {
      setQrUrl('');
    }
    return () => {
      active = false;
    };
  }, [challenge.setupRequired, challenge.otpauthUrl]);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div
        className={`rounded-xl p-3.5 text-xs space-y-2 border ${
          dark
            ? 'bg-slate-800/80 border-emerald-500/30 text-slate-200'
            : 'bg-emerald-50 border-emerald-200 text-slate-800'
        }`}
      >
        <div className="flex items-center gap-2 font-bold text-emerald-500">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            {challenge.setupRequired
              ? 'Activation 2FA (Google / Microsoft Authenticator)'
              : 'Vérification double facteur (2FA TOTP)'}
          </span>
        </div>

        {challenge.setupRequired && (
          <div className="space-y-2.5 text-center pt-1">
            <p className="text-[11px] opacity-90">
              Scannez ce QR code avec Google Authenticator ou Microsoft Authenticator, puis saisissez le code à 6 chiffres.
            </p>
            {qrUrl && (
              <img
                src={qrUrl}
                alt="QR Code 2FA"
                className="mx-auto w-44 h-44 rounded-lg bg-white p-1.5 border border-slate-200"
              />
            )}
            {challenge.manualSecret && (
              <div className="text-[11px] flex items-center justify-center gap-1.5 flex-wrap">
                <span>Clé manuelle :</span>
                <code className="font-mono font-bold px-2 py-0.5 rounded bg-black/20">
                  {challenge.manualSecret}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(challenge.manualSecret || '');
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex items-center text-emerald-400 hover:text-emerald-300"
                  title="Copier la clé"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div>
        <label
          className={`block text-xs font-semibold mb-1 ${
            dark ? 'text-slate-200' : 'text-neutral-700 dark:text-neutral-200'
          }`}
        >
          Code à 6 chiffres (Authenticator) ou code de secours
        </label>
        <input
          type="text"
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          placeholder="123456"
          autoFocus
          required
          className={`w-full px-4 py-3 rounded-xl font-mono text-lg font-extrabold tracking-[0.25em] text-center border focus:outline-none ${
            dark
              ? 'bg-slate-950 border-white/15 text-white focus:border-emerald-400'
              : 'bg-neutral-50 dark:bg-brand-950 border-neutral-300 dark:border-brand-700 text-neutral-900 dark:text-white focus:border-emerald-500'
          }`}
        />
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-400">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !code.trim()}
        className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm transition-colors"
      >
        {loading ? 'Vérification 2FA…' : 'Valider le code 2FA et se connecter'}
      </button>

      <button
        type="button"
        onClick={onBack}
        className={`w-full text-xs font-semibold ${
          dark ? 'text-slate-400 hover:text-white' : 'text-neutral-500 hover:text-neutral-800'
        }`}
      >
        Retour à la saisie du mot de passe
      </button>
    </form>
  );
}

export function TwoFactorRecoveryModal({
  codes,
  onContinue,
}: {
  codes: string[];
  onContinue: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-emerald-500 font-bold text-sm">
        <ShieldCheck className="w-5 h-5" />
        <span>2FA activée : sauvegardez vos 8 codes de secours</span>
      </div>
      <p className="text-xs text-slate-400">
        Ces codes à usage unique permettent de vous connecter si vous perdez votre téléphone. Ils ne seront plus affichés ensuite.
      </p>
      <div className="grid grid-cols-2 gap-2 font-mono text-xs font-bold bg-slate-950/60 border border-white/10 rounded-xl p-3 text-white">
        {codes.map((c) => (
          <div key={c} className="text-center py-1 rounded bg-white/5 border border-white/10">
            {c}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onContinue}
        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
      >
        J’ai sauvegardé mes codes, accéder au tableau de bord
      </button>
    </div>
  );
}
