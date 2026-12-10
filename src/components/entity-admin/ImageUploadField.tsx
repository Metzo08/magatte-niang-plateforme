'use client';

import React, { useState } from 'react';
import { Upload, Trash2, Image as ImageIcon } from 'lucide-react';

interface ImageUploadFieldProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  placeholder?: string;
  onNotify?: (msg: string, err?: boolean) => void;
}

export function ImageUploadField({
  value,
  onChange,
  label = 'Photo du produit / engin',
  placeholder = 'URL de la photo ou téléverser un fichier...',
  onNotify,
}: ImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);

  const compressImageIfNeeded = async (file: File): Promise<File> => {
    const isCompressible =
      file.type.startsWith('image/') &&
      !file.type.includes('gif') &&
      !file.type.includes('svg');
    if (!isCompressible || file.size <= 120 * 1024) {
      return file;
    }

    return new Promise((resolve) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1000;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const cleanName = file.name.replace(/\.[^/.]+$/, '') || 'photo';
            resolve(new File([blob], `${cleanName}.jpg`, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.8
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const preparedFile = await compressImageIfNeeded(file);
      const fd = new FormData();
      fd.append('file', preparedFile);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors du chargement de la photo');
      onChange(data.url);
      onNotify?.('Photo téléversée avec succès !');
    } catch (err: any) {
      onNotify?.(err?.message || 'Erreur upload photo', true);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-[11px] font-semibold text-slate-300">{label}</label>
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-14 h-14 rounded-lg bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Aperçu" className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-500" />
          )}
        </div>
        <div className="flex-1 min-w-[180px] space-y-1.5">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Envoi...' : value ? 'Changer la photo' : 'Importer une photo'}</span>
              <input type="file" accept="image/*" onChange={handleFile} className="hidden" disabled={uploading} />
            </label>
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-950/70 hover:bg-red-900 border border-red-800/60 text-red-200 text-[11px] font-semibold"
              >
                <Trash2 className="w-3 h-3" /> Supprimer photo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
