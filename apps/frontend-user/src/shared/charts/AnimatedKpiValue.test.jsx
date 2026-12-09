import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AnimatedKpiValue from './AnimatedKpiValue';

describe('AnimatedKpiValue', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders formatted integers, currencies, and suffixes immediately in test/reduced mode', () => {
    const { rerender } = render(<AnimatedKpiValue value={250} lang="en" />);
    expect(screen.getByText('250')).toBeInTheDocument();

    rerender(<AnimatedKpiValue value={1250.5} currency="USD" lang="en" />);
    expect(screen.getByText('$1,250.50')).toBeInTheDocument();

    rerender(<AnimatedKpiValue value={400000} currency="KHR" lang="en" />);
    expect(screen.getByText(/400,000/)).toBeInTheDocument();

    rerender(<AnimatedKpiValue value={72} lang="en" suffix="%" />);
    expect(screen.getByText('72%')).toBeInTheDocument();
  });

  it('renders fallback truthfully when value is null or non-finite', () => {
    const { rerender } = render(<AnimatedKpiValue value={null} fallback="Unavailable" />);
    expect(screen.getByText('Unavailable')).toBeInTheDocument();

    rerender(<AnimatedKpiValue value={Number.NaN} fallback="មិនមានទិន្នន័យ" />);
    expect(screen.getByText('មិនមានទិន្នន័យ')).toBeInTheDocument();
  });

  it('respects prefers-reduced-motion when animateInTest is enabled', () => {
    const matchMediaSpy = vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    render(<AnimatedKpiValue value={180} lang="en" animateInTest />);
    expect(screen.getByText('180')).toBeInTheDocument();
    expect(matchMediaSpy).toHaveBeenCalled();
  });

  it('does not attach aria-label to span elements without a role', () => {
    const { container, rerender } = render(<AnimatedKpiValue value={15} lang="en" />);
    expect(container.querySelector('span[aria-label]')).toBeNull();
    expect(screen.getByText('15')).toBeInTheDocument();

    rerender(<AnimatedKpiValue value={23} lang="en" suffix="%" animateInTest />);
    expect(container.querySelector('span[aria-label]')).toBeNull();
    expect(screen.getByText('23%')).toBeInTheDocument();
  });
});
