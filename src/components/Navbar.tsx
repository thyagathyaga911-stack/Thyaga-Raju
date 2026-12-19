import React, { useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Shield,
  ShieldCheck,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { UserProfile, UserRole } from '../types/academic';
import { COLLEGE_INFO } from '../data/catalogDefaults';

export type NavTab =
  | 'home'
  | 'departments'
  | 'library'
  | 'papers'
  | 'announcements'
  | 'about'
  | 'dashboard'
  | 'upload'
  | 'verification'
  | 'bookmarks'
  | 'contact'
  | 'admin'
  | 'search';

interface NavbarProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  isSignedIn: boolean;
  userName: string;
  userRole: UserRole;
  userProfile: UserProfile | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onNavigate,
  isSignedIn,
  userName,
  userRole,
  onOpenAuth,
  onSignOut,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navItems: { id: NavTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'departments', label: 'Departments' },
    { id: 'library', label: 'Study Materials' },
    { id: 'papers', label: 'Previous Papers' },
    { id: 'announcements', label: 'Announcements' },
    { id: 'about', label: 'About AITS' },
  ];

  const roleLabel =
    userRole === 'admin'
      ? 'Administrator'
      : userRole === 'reviewer'
        ? 'Authorized Reviewer'
        : userRole === 'teacher'
          ? 'Faculty'
          : 'Student';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-[0_1px_2px_rgba(15,61,122,0.04)]">
      {/* Subtle AITS blue-green institutional hairline accent */}
      <div className="h-1 w-full bg-gradient-to-r from-[#0f3d7a] via-[#1d4ed8] to-[#15803d]" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 lg:h-[72px] flex items-center justify-between gap-4">
        {/* Left: Official AITS Kadapa Emblem & Institution Name */}
        <button
          type="button"
          onClick={() => {
            onNavigate('home');
            setMobileNavOpen(false);
          }}
          className="flex items-center gap-3 text-left shrink-0 cursor-pointer group"
        >
          <img
            src="/aits-logo.png"
            alt="Annamacharya Institute of Technology and Sciences Kadapa Official Logo"
            className="w-11 h-11 lg:w-12 lg:h-12 object-contain shrink-0 rounded-full bg-white"
          />
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs lg:text-[13px] font-extrabold tracking-tight text-[#0f3d7a] leading-tight group-hover:text-blue-700 transition-colors">
              {COLLEGE_INFO.fullName}
            </p>
            <p className="text-[10px] sm:text-[11px] font-bold tracking-widest text-[#15803d] uppercase mt-0.5">
              {COLLEGE_INFO.subtitle}
            </p>
          </div>
        </button>

        {/* Right: Primary Navigation + Login / Account */}
        <div className="flex items-center gap-4 lg:gap-5 shrink-0">
          <nav className="hidden xl:flex items-center gap-5 text-[13px] font-semibold text-slate-700">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#0f3d7a] border-[#15803d]'
                      : 'text-slate-600 border-transparent hover:text-[#0f3d7a] hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              onNavigate('upload');
              setMobileNavOpen(false);
            }}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-[13px] font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'upload'
                ? 'bg-[#15803d] border-[#15803d] text-white'
                : 'bg-emerald-50 border-emerald-200 text-[#15803d] hover:bg-emerald-100'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Upload
          </button>

          {!isSignedIn ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-3.5 sm:px-4 py-2 text-xs sm:text-[13px] font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login / Register
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 px-3 py-1.5 text-xs sm:text-[13px] font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserIcon className="w-4 h-4 text-[#0f3d7a] shrink-0" />
                <span className="max-w-[115px] truncate">{userName}</span>
                <span className="text-[11px] text-[#15803d] font-mono hidden sm:inline">
                  · {roleLabel}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('dashboard');
                        setMenuOpen(false);
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm font-semibold text-[#0f3d7a] bg-blue-50/50 hover:bg-blue-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#0f3d7a]" />
                      {userRole === 'reviewer'
                        ? 'Reviewer Dashboard'
                        : userRole === 'teacher'
                          ? 'Faculty Dashboard'
                          : userRole === 'admin'
                            ? 'Admin Dashboard'
                            : 'Student Dashboard'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('upload');
                        setMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-slate-500" />
                      Upload Material
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('verification');
                        setMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#15803d]" />
                      {userRole === 'reviewer' || userRole === 'admin'
                        ? 'AI Verification & Review Queue'
                        : 'My AI Verification Logs'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('bookmarks');
                        setMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Bookmark className="w-4 h-4 text-slate-500" />
                      My Bookmarks
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('contact');
                        setMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4 text-slate-500" />
                      Material Requests &amp; Feedback
                    </button>
                    {userRole === 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('admin');
                          setMenuOpen(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-[#0f3d7a] font-semibold hover:bg-blue-50 flex items-center gap-2.5 cursor-pointer"
                      >
                        <Shield className="w-4 h-4 text-[#0f3d7a]" />
                        College Admin Console
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAuth();
                        setMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <UserIcon className="w-4 h-4 text-slate-500" />
                      Academic Profile
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-red-600" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMobileNavOpen((v) => !v)}
            className="xl:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200 cursor-pointer"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileNavOpen && (
        <div className="xl:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeTab === item.id
                  ? 'bg-blue-50 text-[#0f3d7a] font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          {isSignedIn && (
            <button
              type="button"
              onClick={() => {
                onNavigate('dashboard');
                setMobileNavOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#15803d] bg-emerald-50/70 hover:bg-emerald-50 cursor-pointer"
            >
              My Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onNavigate('upload');
              setMobileNavOpen(false);
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Upload Material
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('contact');
              setMobileNavOpen(false);
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Requests &amp; Feedback
          </button>
        </div>
      )}
    </header>
  );
};
