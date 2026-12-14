import { execFile } from 'node:child_process';
import sharp from 'sharp';

// Три пересланных мема и пять кадров рекламного ролика. Срок хранения не ограничен.
const blocked = [
  '6b72918f3ef0c90b', 'a5505b315a2fb170', '5827cc5efc5baf3e',
  '2358a5237c4fc25b', '2359a423745fc673', '2378af23f45fc193',
  '2358a323ec3fc1ce', '2259a327fc69c19f',
].map(hex => BigInt('0x' + hex).toString(2).padStart(64, '0'));

export function blockedImage(hash) {
  const bits = hash.slice('phash:'.length);
  return blocked.some(ref => {
    let diff = 0;
    for (let i = 0; i < 64; i++) if (bits[i] !== ref[i] && ++diff > 10) return false;
    return true;
  });
}

export function normalize(text) {
  return (text || '').normalize('NFKC').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\d]/gu, '');
}

export function forbidden(text) {
  const s = normalize(text);
  if (/подвелитогигодаисвоихродителей|сельдьподшубойсельдьподшубой|traditionalrussiangoodluckcharmtoplaceinsideawallet/.test(s)) return true;
  const ru = s.replace(/[acekmoptxy]/g, c => 'асекмортху'['acekmoptxy'.indexOf(c)]);
  return /(?:секс|интим|эротич\p{L}{0,5}|вирт)(?:для)?(?:перепис|чат|знакомств|услуг|встреч|бот|камера)|(?:девушк[аи]|девочк[аи]|знакомства)для(?:секса?|интима?|вирта?)|выберисвою(?:шлюху|девушкудлясекса)|порно|сексбезобязательств|слив(?:ы)?интим|вебкаммодел|горячиезнакомства/u.test(ru)
    || /onlyfans|fansly|pornhub|sexchat|adultdating|sexcam|sexdating|nudesfor/.test(s)
    || /(?:18\s*\+|🔞)/u.test(text) && /знакомств|перепис|приват|девуш|сливы|канал|бот|чат/.test(ru);
}

async function recognize(buf) {
  const png = await sharp(buf).rotate().resize(1280,1280,{ fit:'inside', withoutEnlargement:true }).grayscale().png().toBuffer();
  return new Promise((resolve, reject) => {
    const child = execFile('tesseract', ['stdin','stdout','-l','rus+eng','--psm','11'],
      { timeout: 10000, env: { ...process.env, OMP_THREAD_LIMIT: '1' } },
      (err, stdout, stderr) => err || /Failed loading language/i.test(stderr) ? reject(new Error('Ошибка OCR')) : resolve(stdout));
    child.stdin.on('error', reject);
    child.stdin.end(png);
  });
}

export async function safeMedia(images) {
  if (!images.length) return false;
  try {
    for (const image of images) if (forbidden(await recognize(image))) return false;
    return true;
  } catch (e) {
    console.warn('Пропуск медиа без проверки:', e.message);
    return false;
  }
}
