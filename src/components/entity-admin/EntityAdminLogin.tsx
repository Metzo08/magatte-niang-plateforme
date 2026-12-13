'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, ArrowLeft, ShieldCheck, Eye, EyeOff, Truck, Layers, FlaskConical, Compass, Building2, Globe } from 'lucide-react';
import type { ManagedEntityId } from '@/lib/entityAuth';
import {
  TwoFactorChallengePanel,
  TwoFactorRecoveryModal,
  type TwoFactorChallengeState,
} from '@/components/common/TwoFactorChallengePanel';

interface EntityAdminLoginProps {
  entityId: ManagedEntityId;
  onSuccess: () => void;
}

const META = {
  p2m: {
    title: 'Espace Gestionnaire P2M Showroom',
    subtitle: 'Pilotage catalogue carrelages & sanitaires, devis, factures, clients & besoins',
    loginEndpoint: '/api/p2m/auth/login',
    defaultUserPlaceholder: 'p2m-gestionnaire',
    backHref: '/entites/p2m',
    backLabel: 'Retour à P2M Showroom',
    accentBg: 'from-sky-500 to-accent-600',
    accentFocus: 'focus:border-sky-400',
    badgeText: 'ACCÈS ISOLÉ · P2M SHOWROOM',
    icon: Layers,
  },
  'sbs-logistik': {
    title: 'Espace Gestionnaire SB-S Logistik',
    subtitle:
      'Exploitation parc engins, expressions de besoins, devis, factures, paiement en ligne, clients & suivi SAV',
    loginEndpoint: '/api/sbs-logistik/auth/login',
    defaultUserPlaceholder: 'logistik-gestionnaire',
    backHref: '/entites/sbs-logistik',
    backLabel: 'Retour à SB-S Logistik',
    accentBg: 'from-amber-500 to-orange-600',
    accentFocus: 'focus:border-amber-400',
    badgeText: 'ACCÈS ISOLÉ · SB-S LOGISTIK',
    icon: Truck,
  },
  'sbs-labo': {
    title: 'Espace Gestionnaire SB-S Labo',
    subtitle: 'Forage hydraulique, essais labo C2/A3 (Casagrande, CBR, Proctor, béton), PV 24h & transmissions SERMA/SB-S Group',
    loginEndpoint: '/api/entity-admin/sbs-labo/auth',
    defaultUserPlaceholder: 'labo-gestionnaire',
    backHref: '/entites/sbs-labo',
    backLabel: 'Retour à SB-S Labo',
    accentBg: 'from-cyan-500 to-teal-600',
    accentFocus: 'focus:border-cyan-400',
    badgeText: 'ACCÈS ISOLÉ · SB-S LABO (C2 & A3)',
    icon: FlaskConical,
  },
  'serma-btp': {
    title: 'Espace Direction Technique SERMA BTP',
    subtitle: 'Réception études SB-S Labo, modélisation 3D/BIM, notes de calcul Eurocodes/DTU & transmission vers SB-S Group',
    loginEndpoint: '/api/entity-admin/serma-btp/auth',
    defaultUserPlaceholder: 'serma-gestionnaire',
    backHref: '/entites/serma-btp',
    backLabel: 'Retour à SERMA BTP',
    accentBg: 'from-indigo-500 to-blue-600',
    accentFocus: 'focus:border-indigo-400',
    badgeText: 'ACCÈS ISOLÉ · SERMA BTP',
    icon: Compass,
  },
  'sbs-group': {
    title: 'Espace Direction Chantiers SB-S Group',
    subtitle: 'Pilotage travaux génie civil, réception plans SERMA & PV Labo, mobilisation SB-S Logistik / Industries / P2M / PGT',
    loginEndpoint: '/api/entity-admin/sbs-group/auth',
    defaultUserPlaceholder: 'sbs-group-gestionnaire',
    backHref: '/entites/sbs-group',
    backLabel: 'Retour à SB-S Group',
    accentBg: 'from-emerald-500 to-teal-600',
    accentFocus: 'focus:border-emerald-400',
    badgeText: 'ACCÈS ISOLÉ · SB-S GROUP',
    icon: Building2,
  },
  pgt: {
    title: 'Espace Direction PGT (Dubaï · Dakar)',
    subtitle: 'Sourcing international, transit portuaire & douane, réapprovisionnement P2M Showroom, SB-S Industries & SB-S Group',
    loginEndpoint: '/api/entity-admin/pgt/auth',
    defaultUserPlaceholder: 'pgt-gestionnaire',
    backHref: '/entites/pgt',
    backLabel: 'Retour à PGT',
    accentBg: 'from-purple-500 to-fuchsia-600',
    accentFocus: 'focus:border-purple-400',
    badgeText: 'ACCÈS ISOLÉ · PGT TRANSIT & SOURCING',
    icon: Globe,
  },
};

export function EntityAdminLogin({ entityId, onSuccess }: EntityAdminLoginProps) {
  const cfg = META[entityId];
  const IconComp = cfg.icon;

  const [username, setUsername] = useState(cfg.defaultUserPlaceholder);
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [challenge, setChallenge] = useState<TwoFactorChallengeState | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(cfg.loginEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          ...(challenge ? { totpCode: totpCode.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Échec de connexion.');
        return;
      }
      if (data.requires2fa) {
        setChallenge({
          setupRequired: Boolean(data.setupRequired),
          manualSecret: data.manualSecret,
          otpauthUrl: data.otpauthUrl,
        });
        return;
      }
      if (Array.isArray(data.recoveryCodes) && data.recoveryCodes.length > 0) {
        setRecoveryCodes(data.recoveryCodes);
        return;
      }
      onSuccess();
    } catch {
      setError('Impossible de joindre le serveur d’authentification.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-brand-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <Link
          href={cfg.backHref}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{cfg.backLabel}</span>
        </Link>

        <div className="bg-slate-900/90 backdrop-blur-xl border border-white/10 rounded-2xl p-7 shadow-2xl space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono font-bold text-slate-300">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                {cfg.badgeText}
              </span>
              <div
                className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cfg.accentBg} flex items-center justify-center text-white shadow-lg`}
              >
                <IconComp className="w-5 h-5" />
              </div>
            </div>

            <h1 className="text-xl font-title font-bold text-white">{cfg.title}</h1>
            <p className="text-xs text-slate-400 leading-relaxed">{cfg.subtitle}</p>
          </div>

          {recoveryCodes ? (
            <TwoFactorRecoveryModal
              codes={recoveryCodes}
              onContinue={() => {
                setRecoveryCodes(null);
                onSuccess();
              }}
            />
          ) : challenge ? (
            <TwoFactorChallengePanel
              challenge={challenge}
              code={totpCode}
              onCodeChange={setTotpCode}
              onSubmit={handleSubmit}
              onBack={() => {
                setChallenge(null);
                setTotpCode('');
                setError('');
              }}
              loading={loading}
              error={error}
              dark
            />
          ) : (
            <>
              {error && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                    Identifiant gestionnaire
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700 text-sm text-white font-mono focus:outline-none ${cfg.accentFocus}`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                    Mot de passe sécurisé
                  </label>
                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      placeholder="••••••••••••"
                      className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700 text-sm text-white font-mono focus:outline-none ${cfg.accentFocus}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3 rounded-xl bg-gradient-to-r ${cfg.accentBg} text-white font-bold text-sm shadow-lg hover:opacity-95 disabled:opacity-60 transition-opacity flex items-center justify-center gap-2`}
                >
                  <Lock className="w-4 h-4" />
                  <span>{loading ? 'Vérification...' : 'Continuer vers le 2FA'}</span>
                </button>
              </form>
            </>
          )}

          <p className="text-[11px] text-slate-500 text-center">
            Session HttpOnly signée HMAC-SHA256 + 2FA TOTP · Strictement isolée des autres entités du groupe.
          </p>
        </div>
      </div>
    </div>
  );
}
