import { cn } from '@/utils/cn';
import React, { ReactElement } from 'react';

interface RevealAnimationProps {
  children: ReactElement<{ className?: string }>;
  duration?: number;
  delay?: number;
  offset?: number;
  instant?: boolean;
  start?: string;
  end?: string;
  direction?: 'up' | 'down' | 'left' | 'right';
  useSpring?: boolean;
  rotation?: number;
  animationType?: 'from' | 'to';
  className?: string;
}

// Keeps the original call sites. The wrapper applies layout classes and leaves
// the entrance animation to CSS, so server and client markup always match.
const RevealAnimation = ({ children, className = '' }: RevealAnimationProps) => {
  if (!React.isValidElement(children)) {
    return null;
  }

  return React.cloneElement(children, { className: cn(children.props.className, className) });
};

export default RevealAnimation;
