import { useEffect } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Ticks } from '../components/messages/Ticks';
import { Avatar, EmptyState } from '../components/common/ui';
import { UIProvider, useUI } from '../context/UIContext';
import { t } from '../i18n';

describe('components', () => {
  it('renders the right tick for each message status', () => {
    const { rerender } = render(<Ticks status="sent" />);
    expect(screen.getByLabelText(t('ticks.sent'))).toBeInTheDocument();
    rerender(<Ticks status="delivered" />);
    expect(screen.getByLabelText(t('ticks.delivered'))).toBeInTheDocument();
    rerender(<Ticks status="read" />);
    expect(screen.getByLabelText(t('ticks.read'))).toHaveClass('text-tick');
    rerender(<Ticks status="pending" />);
    expect(screen.getByLabelText(t('ticks.sending'))).toBeInTheDocument();
  });

  it('falls back to initials when there is no photo', () => {
    render(<Avatar user={{ id: '1', name: 'Sara Ahmed' }} />);
    expect(screen.getByText('SA')).toBeInTheDocument();
  });

  it('shows the online dot', () => {
    render(<Avatar user={{ id: '1', name: 'X' }} online />);
    expect(screen.getByLabelText(t('time.online'))).toBeInTheDocument();
  });

  it('renders empty states', () => {
    render(<EmptyState title={t('chats.noChats')} text={t('chats.noChatsText')} />);
    expect(screen.getByText(t('chats.noChats'))).toBeInTheDocument();
  });

  it('renders error toasts without crashing', () => {
    function TriggerToast() {
      const ui = useUI();
      useEffect(() => {
        ui.error('Test error');
      }, [ui]);
      return null;
    }
    render(<UIProvider><TriggerToast /></UIProvider>);
    expect(screen.getByText('Test error')).toBeInTheDocument();
    expect(screen.getByLabelText(t('common.dismiss'))).toBeInTheDocument();
  });
});
