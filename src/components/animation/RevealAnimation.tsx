import { cn } from '@/utils/cn';
import React, { ReactElement } from 'react';

interface RevealAnimationProps {
  children: ReactElement<{ className?: string; 'data-reveal'?: string }>;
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

// Marks the element for the reveal runtime. Server and client markup are the
// same here: the hidden state is added in the browser only, so hydration stays
// clean and the content is readable without JavaScript.
const RevealAnimation = ({ children, className = '' }: RevealAnimationProps) => {
  if (!React.isValidElement(children)) {
    return null;
  }

  return React.cloneElement(children, {
    className: cn('reveal', children.props.className, className),
    'data-reveal': '',
  });
};

export default RevealAnimation;
