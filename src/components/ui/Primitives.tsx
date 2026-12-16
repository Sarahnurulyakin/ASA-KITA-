import React from 'react';
import {
  ArrowLeft,
  Clock,
  Home,
  LayoutGrid,
  Plus,
  User,
  Wifi,
  BatteryCharging,
  X,
  AlertTriangle,
} from 'lucide-react';
import { ScreenId } from '../../types/asakita';

interface MobileFrameProps {
  children: React.ReactNode;
  darkStatusBar?: boolean;
  bgClassName?: string;
}

export const MobileFrame: React.FC<MobileFrameProps> = ({
  children,
  darkStatusBar = false,
  bgClassName = 'bg-[#F7F9F8]',
}) => {
  return (
    <div
      className={`relative w-full max-w-[396px] min-h-[100dvh] md:min-h-[820px] md:max-h-[852px] mx-auto md:my-4 md:rounded-[38px] md:border-[7px] md:border-[#18241D] overflow-hidden flex flex-col shadow-[0_24px_60px_rgba(12,42,24,0.18)] ${bgClassName}`}
    >
      <div
        className={`shrink-0 flex items-center justify-between px-6 pt-2.5 pb-1 text-[11px] font-bold select-none z-20 ${
          darkStatusBar ? 'text-white' : 'text-[#16221B]'
        }`}
      >
        <span>9:41</span>
        <div className="hidden md:block w-22 h-4 bg-black/15 rounded-full" />
        <div className="flex items-center gap-1.5">
          <div className="flex items-end gap-[1.5px] h-2.5">
            <span className="w-[2px] h-1 bg-current rounded-full" />
            <span className="w-[2px] h-1.5 bg-current rounded-full" />
            <span className="w-[2px] h-2 bg-current rounded-full" />
            <span className="w-[2px] h-2.5 bg-current rounded-full" />
          </div>
          <Wifi className="w-3.5 h-3.5" />
          <BatteryCharging className="w-4 h-4" />
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-y-auto no-scrollbar relative">{children}</div>
    </div>
  );
};

interface TopHeaderProps {
  title: string;
  onBack?: () => void;
  rightText?: string;
  rightElement?: React.ReactNode;
  light?: boolean;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  title,
  onBack,
  rightText,
  rightElement,
  light = false,
}) => (
  <header
    className={`shrink-0 flex items-center justify-between px-3.5 py-2.5 ${
      light ? 'text-white' : 'text-[#16221B] bg-white border-b border-[#EAEFEA]'
    }`}
  >
    <div className="flex items-center gap-2">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali"
          className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
            light ? 'hover:bg-white/15 text-white' : 'hover:bg-[#EEF4F0] text-[#16221B]'
          }`}
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </button>
      )}
      <h1 className="text-[15px] font-bold tracking-tight">{title}</h1>
    </div>
    {rightText && (
      <span
        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
          light ? 'bg-white/20 text-white' : 'bg-[#EAF5EE] text-[#147A42]'
        }`}
      >
        {rightText}
      </span>
    )}
    {rightElement}
  </header>
);

interface BottomNavProps {
  active: 'home' | 'catalog' | 'history' | 'profile';
  onNavigate: (screen: ScreenId) => void;
  onQuickApply: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ active, onNavigate, onQuickApply }) => {
  const itemCls = (isActive: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition cursor-pointer ${
      isActive ? 'text-[#147A42]' : 'text-[#7F8E85] hover:text-[#16221B]'
    }`;

  return (
    <nav className="shrink-0 bg-white border-t border-[#E5EBE7] px-2 pt-1.5 pb-2.5 flex items-center justify-around relative z-20">
      <button type="button" onClick={() => onNavigate('home')} className={itemCls(active === 'home')}>
        <Home className="w-4.5 h-4.5" strokeWidth={active === 'home' ? 2.4 : 1.9} />
        <span>Beranda</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('catalog')}
        className={itemCls(active === 'catalog')}
      >
        <LayoutGrid className="w-4.5 h-4.5" strokeWidth={active === 'catalog' ? 2.4 : 1.9} />
        <span>Katalog</span>
      </button>

      <div className="relative -mt-5">
        <button
          type="button"
          onClick={onQuickApply}
          aria-label="Ajukan Bantuan Baru"
          className="w-12 h-12 rounded-full asakita-gradient text-white flex items-center justify-center asakita-float-shadow border-[3.5px] border-white active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-5.5 h-5.5" strokeWidth={2.8} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onNavigate('history')}
        className={itemCls(active === 'history')}
      >
        <Clock className="w-4.5 h-4.5" strokeWidth={active === 'history' ? 2.4 : 1.9} />
        <span>Riwayat</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('profile')}
        className={itemCls(active === 'profile')}
      >
        <User className="w-4.5 h-4.5" strokeWidth={active === 'profile' ? 2.4 : 1.9} />
        <span>Profil</span>
      </button>
    </nav>
  );
};

interface DonorBottomNavProps {
  active: 'home' | 'matching' | 'history' | 'profile';
  onNavigate: (screen: ScreenId) => void;
  onQuickGift: () => void;
}

export const DonorBottomNav: React.FC<DonorBottomNavProps> = ({
  active,
  onNavigate,
  onQuickGift,
}) => {
  const itemCls = (isActive: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition cursor-pointer ${
      isActive ? 'text-[#147A42]' : 'text-[#7F8E85] hover:text-[#16221B]'
    }`;

  return (
    <nav className="shrink-0 bg-white border-t border-[#E5EBE7] px-2 pt-1.5 pb-2.5 flex items-center justify-around relative z-20">
      <button
        type="button"
        onClick={() => onNavigate('donor-home')}
        className={itemCls(active === 'home')}
      >
        <Home className="w-4.5 h-4.5" strokeWidth={active === 'home' ? 2.4 : 1.9} />
        <span>Beranda</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('donor-matching')}
        className={itemCls(active === 'matching')}
      >
        <LayoutGrid className="w-4.5 h-4.5" strokeWidth={active === 'matching' ? 2.4 : 1.9} />
        <span>Matching</span>
      </button>

      <div className="relative -mt-5">
        <button
          type="button"
          onClick={onQuickGift}
          aria-label="Buat Hibah Baru"
          className="w-12 h-12 rounded-full asakita-gradient text-white flex items-center justify-center asakita-float-shadow border-[3.5px] border-white active:scale-95 transition cursor-pointer relative"
        >
          <Plus className="w-5.5 h-5.5" strokeWidth={2.8} />
          <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] border-2 border-white absolute -top-0.5 -right-0.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onNavigate('donor-matching')}
        className={itemCls(active === 'history')}
      >
        <Clock className="w-4.5 h-4.5" strokeWidth={active === 'history' ? 2.4 : 1.9} />
        <span>Riwayat</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('donor-profile')}
        className={itemCls(active === 'profile')}
      >
        <User className="w-4.5 h-4.5" strokeWidth={active === 'profile' ? 2.4 : 1.9} />
        <span>Profil</span>
      </button>
    </nav>
  );
};

export const RouteMapCard: React.FC<{ caption: string }> = ({ caption }) => (
  <div className="bg-white rounded-2xl p-3 border border-[#E5EBE7] asakita-card-shadow space-y-2">
    <svg viewBox="0 0 320 76" className="w-full h-18 rounded-xl bg-[#EDF5F0]" fill="none">
      <path d="M0 24H320M0 52H320M72 0V76M180 0V76M258 0V76" stroke="#DCE9E1" strokeWidth="4" />
      <path
        d="M42 52C94 52 126 24 188 26C228 27 254 20 278 18"
        stroke="#147A42"
        strokeWidth="3.5"
        strokeDasharray="6 5"
        strokeLinecap="round"
      />
      <circle cx="42" cy="52" r="7" fill="#FFFFFF" stroke="#147A42" strokeWidth="3.5" />
      <path
        d="M278 7C272.5 7 268 11.5 268 17C268 24.5 278 35 278 35C278 35 288 24.5 288 17C288 11.5 283.5 7 278 7Z"
        fill="#147A42"
      />
      <circle cx="278" cy="17" r="3.5" fill="#FFFFFF" />
    </svg>
    <p className="text-[11px] font-semibold text-[#4E6156]">{caption}</p>
  </div>
);

interface ModalProps {
  open: boolean;
  onClose?: () => void;
  title?: string;
  children: React.ReactNode;
  position?: 'center' | 'bottom';
}

export const ModalSheet: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  children,
  position = 'center',
}) => {
  if (!open) return null;

  return (
    <div
      className={`absolute inset-0 z-50 bg-black/48 backdrop-blur-[1.5px] flex ${
        position === 'bottom' ? 'items-end' : 'items-center justify-center p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`bg-white w-full animate-pop-in shadow-2xl ${
          position === 'bottom' ? 'rounded-t-[26px] p-5 pb-6 max-h-[82%] overflow-y-auto' : 'rounded-[24px] p-5 max-w-[340px]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || onClose) && (
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[15px] font-bold text-[#16221B]">{title}</h3>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="w-7 h-7 rounded-full bg-[#F2F5F3] hover:bg-[#E4EBE6] flex items-center justify-center text-[#45564C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
};

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (val: boolean) => void;
  label?: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center cursor-pointer ${
      checked ? 'bg-[#147A42]' : 'bg-[#CBD5CE]'
    }`}
  >
    <span
      className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

export const ErrorAlert: React.FC<{ title: string; message: string }> = ({ title, message }) => (
  <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 flex items-start gap-2.5">
    <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
    <div>
      <p className="text-xs font-bold text-[#B91C1C]">{title}</p>
      <p className="text-[11px] text-[#991B1B] mt-0.5 leading-relaxed">{message}</p>
    </div>
  </div>
);
