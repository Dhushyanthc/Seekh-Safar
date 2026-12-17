import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MobileApp from './MobileApp';

describe('mobile coach screen', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('hides the dish tiles while Aman talks, then shows them', () => {
    render(<MobileApp />);
    fireEvent.click(screen.getByRole('button', { name: /skip/i }));
    act(() => vi.advanceTimersByTime(300));
    // Aman is asking the dish question: no answer buttons yet.
    expect(screen.queryByRole('button', { name: /biryani/i })).toBeNull();
    act(() => vi.advanceTimersByTime(20000));
    expect(screen.getByRole('button', { name: /biryani/i })).toBeInTheDocument();
  });
});
