import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from '../common/Logo';
import { Button } from '../common/UI';
import { useAuth } from '../../context/AuthContext';

export function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <header className="sticky top-0 z-30 border-b border-[#DCE3EB] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="shrink-0" onClick={() => setMenuOpen(false)}>
          <Logo />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          <Link
            to="/"
            className={`text-sm font-medium transition hover:text-[#0F888D] ${
              isHome ? 'text-[#0F888D]' : 'text-[#5C6675]'
            }`}
          >
            Home
          </Link>
          <a
            href={isHome ? '#features' : '/#features'}
            className="text-sm font-medium text-[#5C6675] transition hover:text-[#0F888D]"
          >
            Features
          </a>
          <a
            href={isHome ? '#about' : '/#about'}
            className="text-sm font-medium text-[#5C6675] transition hover:text-[#0F888D]"
          >
            About
          </a>
          <div className="ml-2 flex items-center gap-3">
            {isAuthenticated ? (
              <Link to={isAdmin ? '/admin/users' : '/dashboard'}>
                <Button variant="primary">Open App</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="secondary">Log in</Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary">Register</Button>
                </Link>
              </>
            )}
          </div>
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#DCE3EB] text-[#1B365D] md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="border-t border-[#DCE3EB] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#1B365D] hover:bg-[#F4F6F9]"
            >
              Home
            </Link>
            <a
              href={isHome ? '#features' : '/#features'}
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#1B365D] hover:bg-[#F4F6F9]"
            >
              Features
            </a>
            <a
              href={isHome ? '#about' : '/#about'}
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#1B365D] hover:bg-[#F4F6F9]"
            >
              About
            </a>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {isAuthenticated ? (
                <Link
                  to={isAdmin ? '/admin/users' : '/dashboard'}
                  onClick={() => setMenuOpen(false)}
                  className="col-span-2"
                >
                  <Button variant="primary" className="w-full">
                    Open App
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      Log in
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)}>
                    <Button variant="primary" className="w-full">
                      Register
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
