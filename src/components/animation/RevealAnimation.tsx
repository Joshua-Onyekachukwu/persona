import { cn } from '@/utils/cn';
import React, { ReactElement } from 'react';

interface RevealAnimationProps {
  children: ReactElement<{ className?: string; 'data-reveal'?: string; style?: React.CSSProperties }>;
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
  // Load animation for the first screen. Runs once from CSS, never on scroll.
  introDelay?: number;
}

// Marks the element for the reveal runtime. Server and client markup are the
// same here: the hidden state is added in the browser only, so hydration stays
// clean and the content is readable without JavaScript.
const RevealAnimation = ({ children, className = '', introDelay }: RevealAnimationProps) => {
  if (!React.isValidElement(children)) {
    return null;
  }

  if (introDelay !== undefined) {
    return React.cloneElement(children, {
      className: cn('reveal intro', children.props.className, className),
      style: { ...(children.props.style ?? {}), animationDelay: `${introDelay}ms` },
    });
  }

  return React.cloneElement(children, {
    className: cn('reveal', children.props.className, className),
    'data-reveal': '',
  });
};

export default RevealAnimation;
