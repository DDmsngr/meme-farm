import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { forbidden, blockedImage, safeMedia } from './filter.mjs';

test('Четыре пересланные подписи и варианты рекламы', () => {
  for (const text of [
    'ПОДВЕЛ ИТОГИ ГОДА @ И СВОИХ РОДИТЕЛЕЙ',
    'СЕЛЬДЬ ПОД ШУБОЙ @ СЕЛЬДЬ ПОД ШУБОЙ',
    '🤩 ДЕВУШКИ ДЛЯ СЕКС ПЕРЕПИСОК ТУТ',
    'Traditional Russian good luck charm to place inside a wallet, known as a purse mouse',
    'C.е.к.c  п е р е п и с к а', 'Чат знакомств 18+', 'OnlyFans',
  ]) assert.ok(forbidden(text), text);
  for (const text of ['', 'Рецепт сельди под шубой', 'Подвёл итоги года', 'Кот спрятался в кошельке'])
    assert.equal(forbidden(text), false);
});

test('Пересжатые картинки и первый кадр пересланного видео', () => {
  for (const hex of ['6b72918f3ef0c90b','a5505b315a2fb170','2358a5337c4fc21b','5827cc5efc5baf3e'])
    assert.ok(blockedImage('phash:' + BigInt('0x' + hex).toString(2).padStart(64, '0')));
  assert.equal(blockedImage('phash:' + '0'.repeat(64)), false);
});

test('Реклама внутри альбома и обычная картинка', async () => {
  const render = text => sharp({ text: { text, font: 'DejaVu Sans 38' } }).flatten({ background: 'white' }).png().toBuffer();
  const clean = await render('Завтра будет хорошая погода');
  const ad = await render('ДЕВУШКИ ДЛЯ СЕКС ПЕРЕПИСОК ТУТ');
  assert.equal(await safeMedia([clean]), true);
  assert.equal(await safeMedia([clean, ad]), false);
  assert.equal(await safeMedia([]), false);
});
