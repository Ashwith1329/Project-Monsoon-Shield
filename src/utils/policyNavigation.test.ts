import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPathForTab,
  getTitleForTab,
  isPolicyTab,
  resolveInitialRoute,
  validateContactForm,
} from './policyNavigation';

test('resolveInitialRoute opens policy pages directly without hero', () => {
  assert.deepEqual(resolveInitialRoute('/privacy-policy', ''), {
    showHero: false,
    activeTab: 'privacy',
  });
  assert.deepEqual(resolveInitialRoute('/terms/', ''), {
    showHero: false,
    activeTab: 'terms',
  });
  assert.deepEqual(resolveInitialRoute('/about', ''), {
    showHero: false,
    activeTab: 'about',
  });
  assert.deepEqual(resolveInitialRoute('/contact', ''), {
    showHero: false,
    activeTab: 'contact',
  });
});

test('resolveInitialRoute respects autostart and tab query params', () => {
  assert.deepEqual(resolveInitialRoute('/', '?autostart=1'), {
    showHero: false,
    activeTab: 'dashboard',
  });
  assert.deepEqual(resolveInitialRoute('/', '?tab=hotspots'), {
    showHero: false,
    activeTab: 'hotspots',
  });
  assert.deepEqual(resolveInitialRoute('/', ''), {
    showHero: true,
    activeTab: 'dashboard',
  });
});

test('getPathForTab and isPolicyTab map tabs accurately', () => {
  assert.equal(isPolicyTab('privacy'), true);
  assert.equal(isPolicyTab('dashboard'), false);
  assert.equal(getPathForTab('privacy'), '/privacy-policy');
  assert.equal(getPathForTab('terms'), '/terms');
  assert.equal(getPathForTab('about'), '/about');
  assert.equal(getPathForTab('contact'), '/contact');
  assert.equal(getPathForTab('dashboard'), '/');
  assert.match(getTitleForTab('privacy'), /Privacy Policy/);
});

test('validateContactForm catches invalid inputs and passes valid input', () => {
  const invalid = validateContactForm({
    name: 'A',
    email: 'not-an-email',
    subject: 'Hi',
    message: 'Short',
  });
  assert.ok(invalid.name);
  assert.ok(invalid.email);
  assert.ok(invalid.subject);
  assert.ok(invalid.message);

  const valid = validateContactForm({
    name: 'Ashwith Parlapalle',
    email: 'ashwith@example.com',
    subject: 'Narmada Data Inquiry',
    message: 'Requesting details about the Jabalpur drain diversion dataset.',
  });
  assert.deepEqual(valid, {});
});
