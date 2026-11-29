# Phase E · Title art

## ไฟล์ส่งต่องานภาพ

| ไฟล์ | ขนาด | การใช้งาน |
| --- | --- | --- |
| `art/mockups/2026-11-29_title_mockup.png` | 640×360 | ภาพอ้างอิงสำหรับจัดหน้า Title |
| `art/concept/key_art_title.png` | 1920×1080 | ภาพโลโก้บนฉาก Ember Woods |
| `public/assets/title/title_logo.png` | 432×258 | โลโก้ D พร้อมดาบในฝักของ Aclaire และอัญมณีสี่ธาตุ พื้นโปร่งใส |
| `public/assets/title/title_background.png` | 1280×720 | ฉาก Ember Woods สำหรับหน้า Title |

## สเปกให้ Claude เชื่อมเข้าเกม

- โหลด `assets/title/title_background.png` และ `assets/title/title_logo.png` เป็น image textures ใน preload pipeline โดยใช้ key `title_background` และ `title_logo`
- ใน `TitleScene` วางฉากที่มุมซ้ายบน logical (0, 0) ขนาด 640×360 วางโลโก้ที่ (212, 3) ขนาด 216×129 ใช้ origin (0, 0) และ pixel-art filtering
- เอาชื่อแบบข้อความ ป้าย Phase 3 และ sprite Idle ของ Aclaire ออกจาก Title ให้เหลือโลโก้ภาพ ฉาก และเมนูตาม mockup
- ปุ่มกว้าง 204 px สูง 24 px กึ่งกลาง x=320 และ y=145, 172, 199, 226, 253 ตามลำดับเดิม จัดสถานะเสียงกับคำสั่งเมนูที่ y=292 และข้อความควบคุมสองบรรทัดที่ y=316, 332 โดยใช้ key bindings จากเซฟ
- วางข้อความเตือนการบันทึกที่กึ่งกลาง (320, 276) เมื่อเซฟใช้ไม่ได้ ตรวจ Title ที่ความละเอียดปกติและ `?lowres` พร้อมตรวจปุ่ม เสียง และสถานะเมื่อกดขึ้นลง

## ผลตรวจและข้อสังเกต

- Asset validator ผ่าน 0 ข้อผิดพลาด ตรวจขนาด PNG และ alpha แบบ 0/255 ของโลโก้แล้ว
- ใช้ฉากจาก mockup เดิมเป็นต้นแบบ ปรับสีฉากและโลโก้เข้า master palette สำหรับใช้ในเกม โดยรักษารูปแบบ D ดาบ และอัญมณีทั้งสี่
- `TitleScene` และ preload pipeline อยู่ในขอบเขตของ Claude เกมปัจจุบันยังแสดง Title เดิม งานภาพชุดนี้พร้อมสำหรับการเชื่อมและตรวจภาพในเกมเมื่อเชื่อมเสร็จ
