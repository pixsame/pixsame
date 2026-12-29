import { test } from '../src';
import { cartHtml } from './page';

test('cart page', async ({ page, matchImage }) => {
  await page.setContent(cartHtml(process.env.DEMO_STATE === 'v2'));
  await matchImage();
});
