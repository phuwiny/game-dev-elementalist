import { isMultiAtlas } from '../core/Density';

/**
 * ตรวจว่าไฟล์ JSON ของ asset มีอยู่จริงก่อนสั่งโหลด
 *
 * dev server และ static host หลายเจ้าตอบ index.html (200) แทน 404 เมื่อไม่พบไฟล์
 * ถ้าปล่อยให้ Phaser โหลดตรงๆ จะได้ JSON parse error เต็ม console
 * จึงเช็ก content-type ก่อน ไฟล์ไหนไม่ใช่ JSON ถือว่ายังไม่มี และใช้ placeholder แทน
 */
export async function probeJson(urls: readonly string[]): Promise<Set<string>> {
  return probeFiles(urls, 'json');
}

/** ไฟล์ JSON ที่เป็น atlas หลายหน้า (multipack) จากรายการที่มีอยู่ */
export async function probeMultiAtlas(urls: readonly string[]): Promise<Set<string>> {
  const multi = new Set<string>();
  await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (isMultiAtlas(await res.json())) multi.add(url);
      } catch {
        // อ่านไม่ได้: ถือเป็น atlas หน้าเดียว ให้ Phaser รายงาน error ตามปกติ
      }
    }),
  );
  return multi;
}

/** แบบเดียวกับ probeJson แต่เลือกชนิดไฟล์จาก content-type เช่น 'image/' สำหรับภาพ gallery */
export async function probeFiles(urls: readonly string[], contentType: string): Promise<Set<string>> {
  const found = new Set<string>();
  await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        const type = res.headers.get('content-type') ?? '';
        if (res.ok && type.includes(contentType)) found.add(url);
      } catch {
        // ไม่มีไฟล์หรือ network error: ใช้ placeholder
      }
    }),
  );
  return found;
}
