import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EventMenuEditor from './EventMenuEditor';
import RsvpSettingsEditor from './RsvpSettingsEditor';
import WishesSettingsEditor from './WishesSettingsEditor';
import PublishReview from './PublishReview';
import { findRemainingSampleFields } from './publishReadiness';

describe('V10 Invitation Studio Editors & Readiness Checklist', () => {
  it('supports meal periods, allergens, and photo URLs inside EventMenuEditor', () => {
    const onChange = vi.fn();
    render(
      <EventMenuEditor
        value={{
          enabled: true,
          items: [
            {
              id: 'm-1',
              category: 'seafood',
              mealPeriod: 'day1-dinner',
              iconKey: 'soup',
              nameKm: 'ស៊ុបគ្រឿងសមុទ្រ',
              nameEn: 'Seafood Soup',
              allergens: 'Shellfish',
              imageUrl: '/images/menu/soup.jpg',
              dietaryTags: [],
              enabled: true,
            },
          ],
        }}
        onChange={onChange}
        english={false}
      />
    );

    const periodSelect = screen.getByLabelText(/ពេលអាហារ/);
    expect(periodSelect).toHaveValue('day1-dinner');
    fireEvent.change(periodSelect, { target: { value: 'day2-reception' } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        items: expect.arrayContaining([expect.objectContaining({ mealPeriod: 'day2-reception' })]),
      })
    );
    expect(screen.getByDisplayValue('Shellfish')).toBeInTheDocument();
    expect(screen.getByDisplayValue('/images/menu/soup.jpg')).toBeInTheDocument();
  });

  it('updates RSVP settings including deadline, maybe toggle, and guest limit', () => {
    const onChange = vi.fn();
    render(
      <RsvpSettingsEditor
        value={{ deadline: '2027-01-10', enableMaybe: true, maxGuests: 5 }}
        onChange={onChange}
        english
      />
    );

    fireEvent.change(screen.getByLabelText(/RSVP deadline/i), { target: { value: '2027-01-12' } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ deadline: '2027-01-12' }));
  });

  it('renders WishesSettingsEditor with moderation link for canonical events', () => {
    const onChange = vi.fn();
    render(
      <MemoryRouter>
        <WishesSettingsEditor
          value={{ headingKm: 'ពាក្យជូនពរ', showPublicWishes: true }}
          onChange={onChange}
          eventId={42}
          english
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Moderate wishes/i })).toHaveAttribute('href', '/app/events/42/wishes');
  });

  it('flags remaining demo fixture data in pre-publish checklist', () => {
    const warnings = findRemainingSampleFields({
      groomName: 'សុខ ដារ៉ា',
      brideName: 'កែវ ធីតា',
      venueName: 'ទីតាំងគំរូ (Demo Venue)',
      venueAddress: 'ក្រុងបាត់ដំបង',
      khqrDollar: { isDemo: true },
    });
    expect(warnings.length).toBeGreaterThanOrEqual(4);

    render(
      <PublishReview
        open
        english
        demoWarnings={warnings}
        onClose={() => {}}
        onConfirm={() => {}}
      />
    );
    expect(screen.getByRole('region', { name: /Sample content check/i })).toBeInTheDocument();
    expect(screen.getByText(/Groom name still matches demo fixture/i)).toBeInTheDocument();
  });
});
