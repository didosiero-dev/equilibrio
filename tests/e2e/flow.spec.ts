import { test, expect, type Page } from '@playwright/test';

/** Completa el onboarding con unos valores mínimos. */
async function completeOnboarding(page: Page, weight = '78.4') {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByPlaceholder('Ej. 78').fill(weight);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('heading', { name: 'Hoy', exact: true })).toBeVisible();
}

test.describe('Recorrido principal', () => {
  test('el onboarding lleva a la pantalla de inicio', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Equilibrio' })).toBeVisible();
    await completeOnboarding(page);
    // Un día sin marcar no muestra un veredicto negativo.
    await expect(page.getByText('Tu día empieza aquí')).toBeVisible();
  });

  test('marcar un hábito actualiza la puntuación del día', async ({ page }) => {
    await completeOnboarding(page);

    const desayuno = page.getByRole('radiogroup', { name: 'Desayuno correcto' });
    await desayuno.getByRole('radio', { name: 'Sí' }).click();

    // El desayuno pesa 12 puntos por defecto.
    await expect(page.getByRole('img', { name: 'Puntuación 12 por ciento' })).toBeVisible();
    await expect(desayuno.getByRole('radio', { name: 'Sí' })).toHaveAttribute('aria-checked', 'true');
  });

  test('los datos siguen ahí tras recargar', async ({ page }) => {
    await completeOnboarding(page);
    await page
      .getByRole('radiogroup', { name: 'Cena ligera' })
      .getByRole('radio', { name: 'Sí' })
      .click();
    await expect(page.getByRole('img', { name: 'Puntuación 30 por ciento' })).toBeVisible();

    await page.reload();

    // No vuelve a pedir el onboarding y conserva la puntuación.
    await expect(page.getByRole('heading', { name: 'Hoy', exact: true })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Puntuación 30 por ciento' })).toBeVisible();
  });

  test('se puede navegar entre las secciones', async ({ page }) => {
    await completeOnboarding(page);

    await page.getByRole('button', { name: 'Calendario' }).click();
    await expect(page.getByText('Leyenda')).toBeVisible();

    await page.getByRole('button', { name: 'Progreso' }).click();
    await expect(page.getByRole('heading', { name: 'Progreso' })).toBeVisible();
    await expect(page.getByText('Peso actual')).toBeVisible();

    await page.getByRole('button', { name: 'Libres' }).click();
    await expect(page.getByRole('heading', { name: 'Comidas libres' })).toBeVisible();

    await page.getByRole('button', { name: 'Ajustes' }).click();
    await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
  });

  test('los datos de ejemplo llenan el calendario', async ({ page }) => {
    await completeOnboarding(page);

    await page.getByRole('button', { name: 'Ajustes' }).click();
    await page.getByRole('button', { name: 'Cargar datos de ejemplo' }).click();
    await page.getByRole('button', { name: 'Cargar ejemplo' }).click();
    await expect(page.getByText('Datos de ejemplo cargados.')).toBeVisible();

    await page.getByRole('button', { name: 'Progreso' }).click();
    await expect(page.getByText('Media mensual')).toBeVisible();
  });

  test('registrar el peso lo añade al historial', async ({ page }) => {
    await completeOnboarding(page);
    await page.getByRole('button', { name: 'Progreso' }).click();

    await page.getByRole('button', { name: 'Peso' }).click();
    await page.getByPlaceholder(/Ej\. 76/).fill('77.1');
    await page.getByRole('button', { name: 'Guardar registro' }).click();

    await expect(page.getByText('Peso registrado.')).toBeVisible();
    await expect(page.getByText('77.1 kg').first()).toBeVisible();
  });
});
