# Magma Serpent · D Hybrid · 2026-12-26

สาขา `art/phase-v1-6-lava-prototype` ผลตรวจภาพรอบ Prototype เปิดด้วย `?serpent` แล้วกด Enter

## ภาพและไฟล์ที่เปลี่ยน

- public/assets/sprites/bosses/boss_magma_serpent.png และ .json รวม 49 เฟรมที่ density 3 มีภาพบอส 36 เฟรม ลูกไฟ 4 ลาวา 4 เสาปะทุ 4 และน้ำแข็ง 1 เฟรม ลงรายการใน public/assets/animations.json
- public/assets/backgrounds/w2/bg_w2_boss_far.png ขนาด 1280×720 ใช้ร่วมกับ mid และ near ของ Frozen Passage
- src/scenes/PreloadScene.ts และ GameScene.ts โหลดและเลือกภาพเฉพาะสนามทดลอง ปรับ src/entities/bosses/MagmaTrial.ts ให้แสดงเฟรมตามเวลาเดิม และ src/ui/frozenPassage.ts เพื่อขยับข้อความจับเวลาให้พ้นเขาบอส
- tests/serpentArt.test.ts ตรวจชื่อ จำนวนและขนาดเฟรม ปรับ tools/validate_assets.py ให้รองรับเพดาน 4096 เฉพาะ atlas นี้ตาม ART_HANDOFF §3.3 พร้อมตรวจขนาดเฟรมจริง

## ผลตรวจ

- tools/validate_assets.py ผ่าน 0 errors และ npm run check ผ่าน typecheck, 207 tests ใน 19 files และ production build
- Chrome 960×540 ผ่าน Playwright ใช้คีย์บอร์ดจากหน้า Title ถึง Stage Clear สองรอบ ไม่มี JavaScript exception ค่า elemental-spirit:progress ยังคงว่าง
- เฟส 1 กระโดดข้ามลูกไฟต่ำ ยิง Wata จากฝั่ง แช่แข็ง 5 ช่อง แล้วขึ้นไปยิงจุดอ่อน HP บอส 3 → 2
- เฟส 2 กระโดดข้ามลูกไฟสองครั้งแล้วโจมตี HP บอส 2 → 1
- เฟส 3 หลบลูกไฟคู่และออกจากกรอบก่อนปะทุ จบ HP 5/5 อีกครั้งหยุดเกม 1.55 วินาที เวลาเตือนคงที่ 86.76 ms จากนั้นยืนในเสาลาวาจนจบการปะทุ HP 5 → 4 ครั้งเดียว ทั้งสองรอบโจมตีจน HP บอสเป็น 0 แล้วข้ามไปถึงธง
- เปิด build ผ่าน localhost ยืนยันว่า Adventure เข้าหน้า World Map และ ?lava เข้า lava_lab โดยไม่ร้องขอภาพชุดนี้ ส่วน ?serpent&lowres เข้า serpent_lab และโหลด PNG/JSON ครบ HTTP 200
- พบ HTTP 404 ของ gallery_w1_1 ถึง gallery_w1_3 และเพลง title, world1, stage_clear ที่มีอยู่เดิม ไม่ได้แก้ในงานภาพนี้

## ข้อเลือกและข้อจำกัด

ยึด D Hybrid เป็นหลัก ใช้เพชรฟ้าและไอน้ำเฉพาะช่วง open ท่า swim ขยับขึ้นลงอยู่กับที่ตามตำแหน่งปะทะเดิม ท่าดำใช้ emerge ย้อนกลับ การจับเวลาอิงนาฬิกาบอสใน Prototype คงน้ำแข็ง 3.5 วินาทีและภาพพื้นเดิม 5 ช่องเพื่อแสดงสถานะละลายรายช่อง เฟรม frozen_lava_platform ขนาด 48×16 เก็บใน atlas สำหรับใช้ภายหลัง ไม่มีการเปลี่ยนกลไกหรือปลดล็อก Adventure

## เชื่อม Adventure หลังอนุมัติภาพ

เพิ่ม w2_3 ต่อจาก w2_2 และให้ World Map เปิดตามสถานะผ่าน Frozen Passage เดิม โหลดภาพใน GameScene เฉพาะเมื่อเข้าห้องบอสทั้งสองแบบ ย้ายการโหลดออกจาก PreloadScene คง serpent_lab และ lava_lab แยกจาก Adventure

ตรวจเส้นทางเซฟใหม่และเซฟจาก build ก่อนเชื่อมด่านแล้ว ชนะทั้งสามเฟส กลับแผนที่ โหลดซ้ำและเล่นซ้ำได้ ข้อมูลสะสมเดิมยังครบ npm run check ผ่าน 210 tests ใน 20 ไฟล์ และตรวจภาพผ่าน 0 errors
