// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import SignupPage from '../../app/(auth)/signup/page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
  }) => React.createElement('a', { href, ...rest }, children),
}));

vi.mock('@/lib/data', () => ({
  getDataMode: () => 'mock',
}));

vi.mock('@/lib/store/AppStateContext', () => ({
  useAppState: () => ({ refreshState: vi.fn() }),
}));

describe('SignupPage form validation', () => {
  it('shows inline error when passwords do not match', () => {
    render(React.createElement(SignupPage));

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'secret123' },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: 'different123' },
    });

    fireEvent.submit(screen.getByRole('button', { name: /sign up/i }));

    expect(
      screen.getByText(/Passwords do not match/i)
    ).toBeInTheDocument();
  });
});
