import { test } from '@pixsame/playwright-visual-regression-diff';
import { cartHtml } from './page';

test('cart page', async ({ page, matchImage }) => {
  await page.setContent(cartHtml(process.env.DEMO_STATE === 'v2'));
  await matchImage();
});
