'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  CalendarClock,
  Megaphone,
  Palette,
  PencilRuler,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import type { AdminRole } from '@/lib/constants';
import { pillSpring } from '@/lib/motion';
import { GlassSurface } from '@/components/ui/glass-surface';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (path: string) => boolean;
}

const PUBLIC_ITEMS: NavItem[] = [
  {
    href: '/mekraf',
    label: 'Order Mekraf',
    icon: Palette,
    match: (path) => path === '/' || path.startsWith('/mekraf'),
  },
  {
    href: '/broadcast',
    label: 'Order Broadcast',
    icon: Megaphone,
    match: (path) => path.startsWith('/broadcast'),
  },
];

const ADMIN_MEKRAF_ITEM: NavItem = {
  href: '/admin/mekraf',
  label: 'Admin Mekraf',
  icon: PencilRuler,
  match: (path) => path.startsWith('/admin/mekraf'),
};

const ADMIN_BC_ITEM: NavItem = {
  href: '/admin/broadcast',
  label: 'Admin Broadcast',
  icon: CalendarClock,
  match: (path) => path.startsWith('/admin/broadcast'),
};

const SUPER_ADMIN_ITEM: NavItem = {
  href: '/admin/super',
  label: 'Super Admin',
  icon: ShieldCheck,
  match: (path) => path.startsWith('/admin/super'),
};

export function getNavItemsForRole(role: AdminRole | null): NavItem[] {
  if (role === 'ADMIN_MEKRAF') {
    return [...PUBLIC_ITEMS, ADMIN_MEKRAF_ITEM];
  }
  if (role === 'ADMIN_BC') {
    return [...PUBLIC_ITEMS, ADMIN_BC_ITEM];
  }
  if (role === 'SUPER_ADMIN') {
    return [...PUBLIC_ITEMS, ADMIN_MEKRAF_ITEM, ADMIN_BC_ITEM, SUPER_ADMIN_ITEM];
  }
  return PUBLIC_ITEMS;
}

interface ModuleNavigationProps {
  activePath: string;
  role: AdminRole | null;
  embedded?: boolean;
}

export function ModuleNavigation({
  activePath,
  role,
  embedded = false,
}: ModuleNavigationProps) {
  const reduce = useReducedMotion();
  const items = getNavItemsForRole(role);

  const navContent = (
    <nav aria-label="Navigasi modul" className="min-w-0 max-w-full">
      <div className="nav-scroller flex min-w-0 items-center gap-1 overflow-x-auto">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match(activePath);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`relative isolate flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-white'
                  : 'text-[var(--text)] hover:bg-[var(--brand-soft)]/70'
              }`}
            >
              {active && (
                <motion.span
                  aria-hidden
                  layoutId="arthakarsa-module-pill"
                  transition={reduce ? { duration: 0 } : pillSpring}
                  className="absolute inset-0 -z-10 rounded-full bg-[var(--brand)] shadow-[0_2px_10px_rgba(50,16,24,0.2)]"
                />
              )}
              <Icon size={16} strokeWidth={1.9} aria-hidden />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );

  if (embedded) {
    return (
      <div className="min-w-0 max-w-full rounded-full border border-[var(--border)]/80 bg-[var(--surface-muted)]/75 p-1">
        {navContent}
      </div>
    );
  }

  return <GlassSurface className="w-fit max-w-full p-1.5">{navContent}</GlassSurface>;
}
