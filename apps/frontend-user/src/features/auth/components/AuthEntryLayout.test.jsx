import { lazy } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Login from '../LoginFeature';
import Register from '../RegisterFeature';
import AuthEntryLayout from './AuthEntryLayout';
import { useLanguageStore } from '../../../stores/useLanguageStore';

vi.mock('@/features/auth/hooks/useAuth', () => ({
  useAuth: () => ({ login: vi.fn() }),
}));
vi.mock('./SocialAuthButtons', () => ({ default: () => null }));

afterEach(cleanup);

describe('the shared login and registration layout', () => {
  it.each(['en', 'km'])('keeps the artwork and pause state through form navigation in %s', async lang => {
    useLanguageStore.getState().setLang(lang);
    let loadRegistration;
    const DelayedRegister = lazy(() => new Promise(resolve => { loadRegistration = resolve; }));
    const { container } = render(
      <MemoryRouter initialEntries={['/login?next=%2Ftemplates%2Fbrowse']}>
        <Routes>
          <Route element={<AuthEntryLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<DelayedRegister />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    const artwork = container.querySelector('.login-atelier');
    const composition = container.querySelector('.login-atelier__composition');
    const caption = container.querySelector('.login-atelier__caption').textContent;
    fireEvent.click(screen.getByRole('button', { name: lang === 'en' ? 'Pause illustration animation' : 'ផ្អាកចលនារូបភាព' }));
    const registerLink = container.querySelector('.auth-footer-text a');
    expect(registerLink).toHaveAttribute('href', '/register?next=%2Ftemplates%2Fbrowse');
    fireEvent.click(registerLink);

    // React may retain the old form during a slow transition; the scene must stay.
    await waitFor(() => expect(loadRegistration).toBeTypeOf('function'));
    expect(container.querySelector('.login-atelier')).toBe(artwork);
    await act(async () => { loadRegistration({ default: Register }); });
    expect(container.querySelector('input[autocomplete="name"]')).toBeInTheDocument();
    expect(container.querySelector('.login-atelier')).toBe(artwork);
    expect(container.querySelector('.login-atelier__composition')).toBe(composition);
    expect(artwork).toHaveAttribute('data-paused', 'true');
    expect(container.querySelector('.login-atelier__caption')).toHaveTextContent(caption);

    const loginLink = container.querySelector('.auth-footer-text a');
    expect(loginLink).toHaveAttribute('href', '/login?next=%2Ftemplates%2Fbrowse');
    fireEvent.click(loginLink);
    expect(container.querySelector('input[autocomplete="username"]')).toBeInTheDocument();
    expect(container.querySelector('.login-atelier__composition')).toBe(composition);
    expect(artwork).toHaveAttribute('data-paused', 'true');
  });
});
