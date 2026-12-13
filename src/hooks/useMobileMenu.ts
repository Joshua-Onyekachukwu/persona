'use client';

import { useCallback, useEffect, useState } from 'react';

interface UseMobileMenuReturn {
  isOpen: boolean;
  openMenu: () => void;
  closeMenu: () => void;
  toggleMenu: () => void;
  activeSubmenu: string | null;
  toggleSubmenu: (menuId: string) => void;
  closeAllSubmenus: () => void;
}

/**
 * Custom hook for managing mobile menu state and animations
 * Handles sidebar open/close state, submenu toggles, and body scroll lock
 */
export const useMobileMenu = (): UseMobileMenuReturn => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null);

  // Open mobile menu
  const openMenu = useCallback(() => {
    setIsOpen(true);
    // Prevent body scroll when menu is open
    document.body.classList.add('overflow-hidden');
  }, []);

  // Close mobile menu
  const closeMenu = useCallback(() => {
    setIsOpen(false);
    document.body.classList.remove('overflow-hidden');
  }, []);

  // Toggle mobile menu
  const toggleMenu = useCallback(() => {
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  }, [isOpen, closeMenu, openMenu]);

  // Toggle submenu
  const toggleSubmenu = useCallback((menuId: string) => {
    setActiveSubmenu((current) => (current === menuId ? null : menuId));
  }, []);

  // Close all submenus
  const closeAllSubmenus = useCallback(() => {
    setActiveSubmenu(null);
  }, []);

  // Escape closes the menu
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeMenu]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, []);

  return {
    isOpen,
    openMenu,
    closeMenu,
    toggleMenu,
    activeSubmenu,
    toggleSubmenu,
    closeAllSubmenus,
  };
};
