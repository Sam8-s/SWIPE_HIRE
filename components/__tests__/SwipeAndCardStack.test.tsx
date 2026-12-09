// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SwipeCard } from '../cards/SwipeCard';
import { CardStack } from '../cards/CardStack';
import { getJobs, getProfile } from '../../lib/mockData';
import { calculateMatchScore } from '../../lib/matchScore';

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

describe('SwipeCard and CardStack', () => {
  const profile = getProfile();
  const jobs = getJobs().slice(0, 3);
  const items = jobs.map((job) => ({
    job,
    matchResult: calculateMatchScore(profile, job),
  }));

  it('renders SwipeCard metadata, match score, and expands job details', () => {
    render(
      React.createElement(SwipeCard, {
        job: items[0].job,
        matchResult: items[0].matchResult,
        isTop: true,
        index: 0,
        exitDirection: null,
        onSwipe: vi.fn(),
      })
    );

    expect(screen.getByText(items[0].job.title)).toBeInTheDocument();
    expect(screen.getByText(items[0].job.company)).toBeInTheDocument();
    expect(
      screen.getByText(`${items[0].matchResult.total}%`)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /details/i }));
    expect(screen.getByText(/Job Details & Fit Breakdown/i)).toBeInTheDocument();
  });

  it('triggers onSwipe via CardStack action buttons and keyboard arrows', async () => {
    vi.useFakeTimers();
    const onSwipe = vi.fn();
    const onUndo = vi.fn();

    render(
      React.createElement(CardStack, {
        items,
        totalCount: items.length,
        swipedCount: 0,
        canUndo: true,
        onSwipe,
        onUndo,
        onReset: vi.fn(),
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /like job/i }));
    vi.advanceTimersByTime(200);
    expect(onSwipe).toHaveBeenCalledWith(
      items[0].job,
      'like',
      items[0].matchResult
    );

    fireEvent.keyDown(window, { key: 'z' });
    expect(onUndo).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });

  it('renders empty state when CardStack has no remaining items', () => {
    const onReset = vi.fn();
    render(
      React.createElement(CardStack, {
        items: [],
        totalCount: 5,
        swipedCount: 5,
        canUndo: false,
        onSwipe: vi.fn(),
        onUndo: vi.fn(),
        onReset,
      })
    );

    expect(screen.getByText(/You're all caught up!/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /reset deck/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
