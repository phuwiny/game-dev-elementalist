"""Current player atlas contract and approved combat revision checks."""
from pathlib import Path
import hashlib
import json
import unittest
from PIL import Image
from build_player_movement_atlas import eye_center, COLORS
ROOT=Path(__file__).resolve().parents[2]
class CombatTests(unittest.TestCase):
 def test_packet(self):
  data=json.loads((ROOT/'public/assets/sprites/player/player.json').read_text())
  anims=json.loads((ROOT/'public/assets/animations.json').read_text())
  expected={f"{a['prefix']}{i:03}" for a in anims.values() if a.get('atlas')=='player' for i in range(a['frames'])}
  self.assertEqual(expected,set(data['frames']))
  self.assertEqual(264,sum(not n.startswith('idle_cycle_') for n in expected))
  self.assertEqual(anims['player_idle'],dict(atlas='player',prefix='idle_cycle_',frames=256,frameRate=8,repeat=-1))
  from build_idle_cycle import timeline
  sequence=timeline()
  for sec,pose in [(5,'look'),(10,'tilt'),(15,'stretch'),(30,'yawn')]:
   self.assertEqual(sequence[sec*8:sec*8+10],[f'idle_{pose}_{i:03}' for i in range(10)])
  atlas=Image.open(ROOT/'public/assets/sprites/player/player.png').convert('RGBA')
  for name,info in data['frames'].items():
   if name.startswith('idle_cycle_'):
    self.assertEqual(info,data['frames'][sequence[int(name[-3:])]])
    continue
   with self.subTest(frame=name):
    r=info['frame'];w,h=r['w'],r['h']
    self.assertFalse(info['trimmed']);self.assertFalse(info['rotated'])
    self.assertEqual({'x':.5,'y':1.0},info['pivot'])
    frame=atlas.crop((r['x'],r['y'],r['x']+w,r['y']+h))
    source=Image.open(ROOT/f'art/frames/player/{name}.png').convert('RGBA')
    self.assertEqual(source.tobytes(),frame.tobytes())
    if name.startswith("victory_"):
     lift = (0,0,5,14,21,24,20,12,2,0,0,0,0,0,0,0)
     self.assertEqual(128-lift[int(name[-3:])],frame.getbbox()[3])
    elif name.startswith(('air_attack_', 'double_jump_')):
     self.assertGreater(frame.getbbox()[1], 0)
     self.assertLess(frame.getbbox()[3], 128)
    elif not name.startswith(('run_', 'dash_', 'glide_', 'ground_slam_', 'land_')):  # Run contact heights are checked in test_player_atlas.
     self.assertEqual(128,frame.getbbox()[3])
    self.assertEqual((192 if name.startswith(('attack_', 'air_attack_')) else 128 if name.startswith(('run_', 'dash_')) else 96,128),frame.size)
    self.assertLessEqual(set(frame.getchannel('A').get_flattened_data()),{0,255})
    self.assertLessEqual({p[:3] for p in frame.get_flattened_data() if p[3]},set(COLORS))
    if name.startswith(('attack_', 'air_attack_')):self.assertLessEqual(frame.getbbox()[2],176)
 def test_approved_actions(self):
  # Approved Aclaire Idle shading (2026-12-20). Compare decoded pixels independently of PNG encoding.
  clips=json.loads((ROOT/'public/assets/animations.json').read_text())
  for atlas,action,count,rate,digest in [
   ('player','air_attack',8,32,'a747d8df666e5d8174c43c01a4b6ff1eb6bc9c22133808c189b2b06b93ec1ea8'),
   ('player','double_jump',16,16/.26,'a337cf4de6a891df09d6edc7083358fb8561e8c15f3f65e821b21d5439fee2ac'),
   ('player','attack_1',8,32,'8cca7cd53cffa262d03f6fecf50728a4a0be96bd9bdbf85fad1fb03f757e0d5e'),
   ('player','attack_2',8,32,'f760f9455c22f113f33ce43e0a2654f63d269eab6ab1b98a9bc236880c3d2175'),
   ('player','attack_3',10,32,'2965e4612c339386539daa348749dcab66fe072692c453c6b37ee7193c6fd004'),
   ('fx','double_jump_wind',8,8/.36,'5c27954d3cea2cee5dca3e7b68d90d4ef2ac2ccede007652f086633c74074a64'),
  ]:
   with self.subTest(action=action):
    self.assertEqual(clips[f'{atlas}_{action}'],dict(atlas=atlas,prefix=action+'_',frames=count,frameRate=rate,repeat=0))
    path=ROOT/'public/assets/sprites'/atlas/atlas
    frames=json.loads(path.with_suffix('.json').read_text())['frames']
    sheet=Image.open(path.with_suffix('.png')).convert('RGBA')
    pixels=hashlib.sha256()
    for i in range(count):
     rect=frames[f'{action}_{i:03}']['frame']
     x,y=rect['x'],rect['y']
     pixels.update(sheet.crop((x,y,x+rect['w'],y+rect['h'])).tobytes())
    self.assertEqual(pixels.hexdigest(),digest)

 def test_idle_anchor_and_hurt(self):
  eyes=[eye_center(Image.open(ROOT/f'art/frames/player/idle_{i:03}.png').convert('RGBA')) for i in (0,1,2,4,5)]
  for axis in (0,1):
   values=[p[axis] for p in eyes];self.assertLessEqual(max(values)-min(values),1.5)
  self.assertNotEqual(Image.open(ROOT/'art/frames/player/hurt_000.png').tobytes(),Image.open(ROOT/'art/frames/player/hurt_001.png').tobytes())
if __name__=='__main__':unittest.main()
