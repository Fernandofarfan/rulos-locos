import { test, expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockData } from './mockData';

test.use({ serviceWorkers: 'block' });

for (const colorScheme of ['light', 'dark'] as const) test(`secciones y herramientas sin violaciones serias o críticas (${colorScheme})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme });
    await mockData(page);
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    const violations: string[] = [];
    for (const [main, sub] of [
        ['Dashboard', ''], ['Tasas', 'Acciones & Mercados'], ['Arbitraje', ''],
        ['Herramientas', 'Consumo & Ahorro'], ['', 'Créditos & UVA'], ['', 'Inversión & Retornos'],
        ['Análisis', ''], ['Portfolio', ''],
    ]) {
        if (main) await page.getByRole('button', { name: main, exact: true }).first().click();
        if (sub) await page.getByRole('button', { name: sub, exact: true }).first().click();
        await page.waitForTimeout(1500);
        const results = await new AxeBuilder({ page }).analyze();
        for (const issue of results.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')) {
            violations.push(`${main || 'Herramientas'} ${sub}: ${issue.id} (${issue.nodes.length}) ${issue.nodes.map(node => `${node.target.join(' ')} ${node.html} ${node.failureSummary}`).join('; ')}`);
        }
    }
    expect(violations).toEqual([]);
});

// ── Modales: axe + trampa de foco + Escape ──────────────────────────────────

/** Simula un usuario autenticado (refresh + /me mockeados). Debe llamarse DESPUÉS de mockData. */
async function mockAuth(page: Page) {
    const user = { id: 'e2e-user', email: 'e2e@test.com', name: 'E2E', twoFactorEnabled: false, apiKeys: [] };
    await page.route('**/api/auth/refresh', route => route.fulfill({ json: { token: 'e2e-token', user } }));
    await page.route('**/api/auth/me', route => route.fulfill({ json: user }));
    await page.route('**/api/auth/2fa/generate', route => route.fulfill({
        json: {
            secret: 'JBSWY3DPEHPK3PXP',
            qrCode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        },
    }));
}

interface AxeCounts { seriousCritical: string[]; moderate: number; minor: number }

async function axeDialog(page: Page, selector?: string): Promise<AxeCounts> {
    let builder = new AxeBuilder({ page });
    if (selector) {
        builder = builder.include(selector);
        // Espera a que terminen las animaciones de entrada (fadeInUp anima opacity):
        // si axe mide a media animación, los colores calculados salen mezclados con
        // el fondo de la página y reportan contrastes falsos.
        await page.locator(selector).first().evaluate(el =>
            Promise.race([
                Promise.all(
                    el.getAnimations({ subtree: true })
                        .filter(a => a.effect !== null && a.effect.getComputedTiming().iterations !== Infinity)
                        .map(a => a.finished.catch(() => undefined)),
                ),
                new Promise(resolve => setTimeout(resolve, 3000)),
            ]),
        );
    }
    const results = await builder.analyze();
    const seriousCritical: string[] = [];
    let moderate = 0;
    let minor = 0;
    for (const issue of results.violations) {
        if (issue.impact === 'serious' || issue.impact === 'critical') {
            seriousCritical.push(`${issue.id} (${issue.nodes.length}) ${issue.nodes.map(n => `${n.target.join(' ')} :: ${n.failureSummary}`).join('; ')}`);
        } else if (issue.impact === 'moderate') moderate += issue.nodes.length;
        else minor += issue.nodes.length;
    }
    return { seriousCritical, moderate, minor };
}

/** Devuelve true si el elemento con foco está dentro del diálogo. */
async function focusInside(page: Page, dialog: Locator): Promise<boolean> {
    return dialog.evaluate(el => el.contains(document.activeElement));
}

/** Verifica la trampa de foco: Tab/Shift+Tab nunca salen del diálogo. */
async function assertFocusTrap(page: Page, dialog: Locator) {
    await expect(dialog).toBeVisible();
    // Al abrirse, el foco debe quedar dentro del diálogo
    await expect.poll(() => focusInside(page, dialog), { message: 'el foco inicial debe quedar dentro del diálogo' }).toBe(true);
    const focusableCount = await dialog.locator('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])').count();
    expect(focusableCount).toBeGreaterThan(0);
    // Tab para adelante más veces que elementos → el foco no puede escapar
    for (let i = 0; i < focusableCount + 2; i++) {
        await page.keyboard.press('Tab');
        expect(await focusInside(page, dialog), `Tab #${i + 1} salió del diálogo`).toBe(true);
    }
    // Shift+Tab para atrás más veces que elementos → tampoco escapa
    for (let i = 0; i < focusableCount + 2; i++) {
        await page.keyboard.press('Shift+Tab');
        expect(await focusInside(page, dialog), `Shift+Tab #${i + 1} salió del diálogo`).toBe(true);
    }
}

/** Verifica que Escape cierra el diálogo. */
async function assertEscapeCloses(page: Page, dialog: Locator) {
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
}

test('SettingsModal: axe + focus trap + Escape', async ({ page }) => {
    await mockData(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Ajustes del sistema' }).click();
    const dialog = page.locator('[role="dialog"][aria-label="Configuración"]');
    await expect(dialog).toBeVisible();
    const axe = await axeDialog(page, '[role="dialog"]');
    console.log(`SettingsModal axe — moderate: ${axe.moderate}, minor: ${axe.minor}`);
    expect(axe.seriousCritical).toEqual([]);
    await assertFocusTrap(page, dialog);
    await assertEscapeCloses(page, dialog);
});

test('LoginModal: axe + focus trap + Escape', async ({ page }) => {
    await mockData(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Ingresar', exact: true }).first().click();
    const dialog = page.locator('[role="dialog"][aria-label="Iniciar sesión"]');
    await expect(dialog).toBeVisible();
    const axe = await axeDialog(page, '[role="dialog"]');
    console.log(`LoginModal axe — moderate: ${axe.moderate}, minor: ${axe.minor}`);
    expect(axe.seriousCritical).toEqual([]);
    await assertFocusTrap(page, dialog);
    await assertEscapeCloses(page, dialog);
});

test('KeyboardShortcutsModal: axe + focus trap + Escape', async ({ page }) => {
    await mockData(page);
    await page.goto('/');
    await page.locator('body').click();
    await page.keyboard.press('Shift+Slash'); // '?'
    const dialog = page.locator('[role="dialog"][aria-label="Atajos de teclado"]');
    await expect(dialog).toBeVisible();
    const axe = await axeDialog(page, '[role="dialog"]');
    console.log(`KeyboardShortcutsModal axe — moderate: ${axe.moderate}, minor: ${axe.minor}`);
    expect(axe.seriousCritical).toEqual([]);
    await assertFocusTrap(page, dialog);
    await assertEscapeCloses(page, dialog);
});

test('SettingsOverlay con TwoFactorManager: axe + focus trap + Escape', async ({ page }) => {
    await mockData(page);
    await mockAuth(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Configurar alertas y notificaciones' }).click();
    const dialog = page.locator('[role="dialog"][aria-label="Configuración de alertas"]');
    await expect(dialog).toBeVisible();
    // TwoFactorManager visible para usuario autenticado
    await expect(dialog.getByText('Comenzar Configuración')).toBeVisible();
    const axe = await axeDialog(page, '[role="dialog"]');
    console.log(`SettingsOverlay axe — moderate: ${axe.moderate}, minor: ${axe.minor}`);
    expect(axe.seriousCritical).toEqual([]);
    await assertFocusTrap(page, dialog);
    await assertEscapeCloses(page, dialog);
});

test('PortfolioCSVImport (estado abierto con mapeo): axe', async ({ page }) => {
    await mockData(page);
    await mockAuth(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Portfolio', exact: true }).first().click();
    const details = page.locator('details', { hasText: 'Importar CSV genérico' });
    await expect(details).toBeVisible();
    await details.locator('summary').click();
    await details.locator('input[type="file"]').setInputFiles({
        name: 'posiciones.csv', mimeType: 'text/csv',
        buffer: Buffer.from('activo,cantidad,precio\nBTC,0.1,50000\nETH,2,2000\n'),
    });
    // Estado abierto completo: selects de mapeo + vista previa + botón importar
    await expect(details.getByText('Importar sin borrar posiciones')).toBeVisible();
    const axe = await axeDialog(page, 'details');
    console.log(`PortfolioCSVImport axe — moderate: ${axe.moderate}, minor: ${axe.minor}`);
    expect(axe.seriousCritical).toEqual([]);
});
