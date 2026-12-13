// The panel (M7.1) from a test's side: the road width combobox, the tabs, the Answer rows.
import { expect, type Page } from '@playwright/test';

export const roadBox = (page: Page) => page.getByRole('combobox', { name: /^Road width/ });

/** Pick a common width the way a user does: open the list, click the option. */
export async function pickRoad(page: Page, w: number) {
  await roadBox(page).click();
  await page.getByRole('listbox', { name: 'Common road widths' }).getByRole('option', { name: `${w} m`, exact: true }).click();
  await expect(roadBox(page)).toHaveValue(String(w));
}

export const tab = (page: Page, name: 'Answer' | 'Designs' | 'Rules' | 'More') => page.getByRole('tab', { name: new RegExp(`^${name}`) });
export async function openTab(page: Page, name: 'Answer' | 'Designs' | 'Rules' | 'More') {
  await tab(page, name).click();
  await expect(tab(page, name)).toHaveAttribute('aria-selected', 'true');
}

/** An Answer row by its label, and its parts. */
export const row = (page: Page, label: string) => page.locator(`[data-row="${label}"]`);
export const rowValue = (page: Page, label: string) => row(page, label).locator('.row-v').innerText();
export const rowCalc = (page: Page, label: string) => row(page, label).locator('.row-calc').innerText();

/** The number in a text such as "9,600 m²" or "+3,840 m²". */
export const num = (s: string) => Number(s.replace(/[^\d.]/g, ''));
