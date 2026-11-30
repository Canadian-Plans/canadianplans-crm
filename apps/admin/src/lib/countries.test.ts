import { describe, expect, it } from 'vitest';

import { countryFlag, countryName } from './countries';

describe('countryName', () => {
  it('reads an ISO code as the country’s English name', () => {
    expect(countryName('IN')).toBe('India');
    expect(countryName('ca')).toBe('Canada');
  });

  it('keeps an unknown or malformed code as given', () => {
    expect(countryName('ZZ')).toBe('ZZ');
    expect(countryName('XQ')).toBe('XQ');
    expect(countryName('India')).toBe('India');
    expect(countryName('')).toBe('');
  });
});

describe('countryFlag', () => {
  it('turns an ISO code into its flag emoji', () => {
    expect(countryFlag('CA')).toBe('\u{1F1E8}\u{1F1E6}');
    expect(countryFlag('in')).toBe('\u{1F1EE}\u{1F1F3}');
  });

  it('shows no flag for a malformed code', () => {
    expect(countryFlag('')).toBe('');
    expect(countryFlag('CAN')).toBe('');
    expect(countryFlag('C1')).toBe('');
  });
});
