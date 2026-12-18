import type { ReactNode } from 'react';

interface GlassSurfaceProps {
  children: ReactNode;
  className?: string;
}

export function GlassSurface({ children, className = '' }: GlassSurfaceProps) {
  return <div className={`glass-surface ${className}`}>{children}</div>;
}
