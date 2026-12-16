import React from 'react';
import { AidItem } from '../types/asakita';

export const AsakitaShieldLogo: React.FC<{ size?: number; inverted?: boolean }> = ({
  size = 64,
  inverted = false,
}) => (
  <img
    src="/assets/asakita-logo.png"
    alt="ASAKITA Logo"
    width={size}
    height={size}
    style={{ width: size, height: size }}
    className={`object-contain shrink-0 ${
      inverted ? 'rounded-[22px]' : 'rounded-[18px] shadow-sm'
    }`}
  />
);

export const HeartLock3D: React.FC<{ size?: number }> = ({ size = 128 }) => (
  <img
    src="/assets/glossy-sitr.png"
    alt="Privasi Sitr Terjaga"
    width={size}
    height={size}
    style={{ width: size, height: size }}
    className="object-contain rounded-3xl shrink-0"
  />
);

export const GiftBox3D: React.FC<{ size?: number }> = ({ size = 128 }) => (
  <img
    src="/assets/glossy-hibah.png"
    alt="Hibah Amanah"
    width={size}
    height={size}
    style={{ width: size, height: size }}
    className="object-contain rounded-3xl shrink-0"
  />
);

export const GroceryBag3D: React.FC<{ size?: number }> = ({ size = 128 }) => (
  <img
    src="/assets/glossy-pangan.png"
    alt="Pangan Layak"
    width={size}
    height={size}
    style={{ width: size, height: size }}
    className="object-contain rounded-3xl shrink-0"
  />
);

export const CheckBadge3D: React.FC<{ size?: number }> = ({ size = 112 }) => (
  <img
    src="/assets/glossy-berhasil.png"
    alt="Berhasil Terverifikasi"
    width={size}
    height={size}
    style={{ width: size, height: size }}
    className="object-contain rounded-3xl shrink-0"
  />
);

export const WarningTriangle3D: React.FC<{ size?: number }> = ({ size = 68 }) => (
  <img
    src="/assets/glossy-perhatian.png"
    alt="Perhatian"
    width={size}
    height={size}
    style={{ width: size, height: size }}
    className="object-contain rounded-2xl shrink-0"
  />
);

export const LocationPin3D: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <img
    src="/assets/glossy-lokasi.png"
    alt="Lokasi"
    width={size}
    height={size}
    style={{ width: size, height: size }}
    className="object-contain rounded-xl shrink-0"
  />
);

export const OfflineCloud3D: React.FC<{ size?: number }> = ({ size = 120 }) => (
  <img
    src="/assets/offline-cloud.png"
    alt="Sinyal Terputus"
    width={size}
    style={{ width: size, height: 'auto' }}
    className="object-contain rounded-2xl shrink-0"
  />
);

export const AidThumbnail: React.FC<{ type: AidItem['iconType']; size?: number }> = ({
  type,
  size = 52,
}) => {
  const srcMap: Record<AidItem['iconType'], string> = {
    sembako: '/assets/glossy-pangan.png',
    makanan: '/assets/aid-makanan.png',
    lansia: '/assets/aid-lansia.png',
    anak: '/assets/glossy-hibah.png',
    bayi: '/assets/aid-anak.png',
    ibadah: '/assets/glossy-hibah.png',
  };

  return (
    <img
      src={srcMap[type]}
      alt={type}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="object-contain rounded-xl shrink-0"
    />
  );
};

export const ParcelPhotoIllustration: React.FC = () => (
  <img
    src="/assets/parcel-photo.png"
    alt="Contoh bukti paket tanpa wajah"
    className="w-full h-36 object-cover rounded-xl"
  />
);
