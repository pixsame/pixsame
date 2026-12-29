export const cartHtml = (v2: boolean): string => `<!doctype html>
<html><head><style>
  body { margin: 0; font: 18px/1.5 system-ui, sans-serif; background: #f6f7f9; color: #1c2530; }
  main { max-width: 560px; margin: 0 auto; padding: 28px 24px; }
  h1 { margin: 0 0 16px; font-size: 28px; }
  .promo { background: #fde9a9; border-radius: 8px; padding: 10px 14px; margin-bottom: 16px; font-weight: 600; }
  ul { list-style: none; padding: 0; margin: 0 0 12px; }
  li { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #d9dee5; }
  .total { font-weight: 600; margin: 8px 0 18px; }
  .checkout { font: inherit; font-weight: 600; color: #fff; background: #0b6e8a; border: 0; padding: 12px 20px; border-radius: ${v2 ? 4 : 10}px; }
</style></head><body><main>
  <h1>Cart</h1>
  ${v2 ? '<div class="promo">Free shipping</div>' : ''}
  <ul><li><span>Notebook</span><span>12.50</span></li><li><span>Pen</span><span>12.49</span></li></ul>
  <p class="total">Total: 24.99</p>
  <button class="checkout">Checkout</button>
</main></body></html>`;
