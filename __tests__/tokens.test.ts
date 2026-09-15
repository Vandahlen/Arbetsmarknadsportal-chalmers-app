import fs from 'fs';
import path from 'path';

const APP = fs.readFileSync(path.join(__dirname, '..', 'App.tsx'), 'utf8');

// Values from the printed profile doc that are NOT in the shipping app.
// Measured replacements live in kar-ui-kit's `surfaces`.
const STALE = ['#121212', '#634C3D', '#A0A0A0', '#333333', '#2C2C2C'];

test('App.tsx defines no private theme', () => {
  expect(APP).not.toContain('const getTheme');
  expect(APP).not.toContain('BRAND_COLORS');
});

test('App.tsx contains no stale surface colours', () => {
  const found = STALE.filter(hex => APP.includes(hex));
  expect(found).toEqual([]);
});

test('App.tsx takes its theme from the kit', () => {
  expect(APP).toMatch(/import\s*\{[^}]*useTheme[^}]*\}\s*from\s*'kar-ui-kit'/);
  expect(APP).toContain('<ThemeProvider');
});

test('App.tsx does not redefine the type ramp', () => {
  expect(APP).not.toContain('const FONT = {');
  expect(APP).not.toContain("'OpenSans-Regular'");
});

test('App.tsx uses kit typography and radii', () => {
  expect(APP).toMatch(/import\s*\{[^}]*typography[^}]*\}\s*from\s*'kar-ui-kit'/);
  expect(APP).toContain('...typography.');
});

test('the primary button is not a pill', () => {
  expect(APP).not.toContain('borderRadius: 999');
});
