import type { ComponentPropsWithRef, MouseEvent } from 'react';
import { navigate, withBase } from '@/lib/router';

export interface LinkProps extends Omit<ComponentPropsWithRef<'a'>, 'href'> {
  to: string;
  hash?: string;
  replace?: boolean;
}

/**
 * Semantic anchor link using client-side navigation for plain left-clicks while
 * preserving Cmd/Ctrl+click, middle-click, Shift+click, right-click, and crawlers.
 */
export function Link({ to, hash, replace, onClick, target, children, ...rest }: LinkProps) {
  const href = `${withBase(to)}${hash ?? ''}`;

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      target ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    navigate(to, { replace, hash });
  };

  return (
    <a href={href} target={target} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
