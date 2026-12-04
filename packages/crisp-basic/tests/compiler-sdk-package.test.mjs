// SPDX-License-Identifier: BSD-3-Clause
// Package validation uses explicit fixture images, never simulated SDK success.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const checks = String.raw`
import importlib.util,json,pathlib,runpy,struct,tempfile,unittest
root=pathlib.Path.cwd()
spec=importlib.util.spec_from_file_location('sdk_builder',root/'scripts/build-sdk-target.py')
sdk=importlib.util.module_from_spec(spec);spec.loader.exec_module(sdk)

class FakeEnvironment(dict):
 def subst(self,value):
  for name,replacement in self.items():
   if isinstance(replacement,str): value=value.replace('$'+name,replacement).replace('$'+'{'+name+'}',replacement)
  return value
 def AddPostAction(self,target,action): self.action=action;self.target=target

class FlashPackage(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
  self.directory=pathlib.Path(self.temp.name);self.build=self.directory/'build';self.build.mkdir()
  self.board=sdk.CONFIG['boards']['esp32-c3']
  (self.directory/'board.json').write_text(json.dumps(self.board))
  self.extra=self.directory/'framework';self.extra.mkdir()
  self.images=[(0,self.build/'bootloader.bin',4096),(0x8000,self.build/'partitions.bin',3072),
               (0xe000,self.extra/'boot_app0.bin',8192),(0x10000,self.build/'firmware.bin',65536)]
  for address,filename,length in self.images:filename.write_bytes(bytes([address//4096%256])*length)
  self.env=FakeEnvironment(PROJECT_DIR=str(self.directory),BUILD_DIR=str(self.build),PROGNAME='firmware',
    ESP32_APP_OFFSET='0x10000',FLASH_EXTRA_IMAGES=[(hex(a),str(p)) for a,p,n in self.images[:-1]])
  runpy.run_path(str(root/'compiler-platforms/sdk/capture.py'),init_globals={'Import':lambda name:None,'env':self.env})
  self.env.action([],[],self.env)
 def test_collects_external_boot_image_and_exact_flash_offsets(self):
  files=sdk.firmware_files(self.build,self.board)
  self.assertEqual(set(files),{'bootloader.bin','partitions.bin','boot_app0.bin','firmware.bin','flash.json'})
  manifest=json.loads(files['flash.json'])
  self.assertEqual([image['offset'] for image in manifest['images']],[0,0x8000,0xe000,0x10000])
  self.assertEqual(manifest['upload']['args'],['--chip','esp32c3','write_flash','0x0','bootloader.bin',
    '0x8000','partitions.bin','0xe000','boot_app0.bin','0x10000','firmware.bin'])
  self.assertEqual(manifest['validation'],{'status':'build-only','hardware':'not-run'})
  self.assertNotIn(str(self.directory),files['flash.json'].decode())
  self.assertEqual(len(manifest['images'][0]['sha256']),64)
 def test_missing_external_boot_image_is_a_build_failure(self):
  (self.extra/'boot_app0.bin').unlink()
  with self.assertRaisesRegex(ValueError,'required flash image is missing'):sdk.firmware_files(self.build,self.board)
 def test_incomplete_and_overlapping_layouts_are_rejected(self):
  path=self.build/'crispbasic-flash.json';manifest=json.loads(path.read_text())
  manifest['images'].pop();path.write_text(json.dumps(manifest))
  with self.assertRaisesRegex(ValueError,'omitted required boot-support'):sdk.firmware_files(self.build,self.board)
  self.env.action([],[],self.env);manifest=json.loads(path.read_text())
  manifest['images'][0]['offset']=0xe000;path.write_text(json.dumps(manifest))
  with self.assertRaisesRegex(ValueError,'overlap'):sdk.firmware_files(self.build,self.board)
 def test_exported_project_contains_the_capture_hook(self):
  source=self.directory/'input.c';source.write_text('int main(void){return 0;}')
  files=sdk.project_files(source,self.board)
  self.assertIn(b'extra_scripts = post:capture.py',files['platformio.ini'])
  self.assertIn('capture.py',files)
  self.assertIn(b'FLASH_EXTRA_IMAGES',files['capture.py'])
  for target in ('stm32','microbit-v2'):
   ini=sdk.project_files(source,sdk.CONFIG['boards'][target])['platformio.ini']
   self.assertIn(b'_printf_float',ini)
   self.assertNotIn(b'_scanf_float',ini)
 def test_esp8266_ram_accounting_uses_addresses_instead_of_flash_write_flags(self):
  board=sdk.CONFIG['boards']['esp8266'];header=bytearray(52)
  header[:6]=b'\x7fELF\x01\x01';struct.pack_into('<H',header,18,94)
  # A large writable flash section, read-only DRAM constants and DRAM BSS.
  payload=bytes(270000);offset=52+len(payload);sections=[]
  for kind,flags,address,position,length in [(1,3,0x40201010,52,250000),
     (1,2,0x3ffe8000,250052,20000),(8,3,0x3ffed000,0,1000)]:
   sections.append(struct.pack('<10I',0,kind,flags,address,position,length,0,0,4,0))
  struct.pack_into('<I',header,32,offset);struct.pack_into('<HH',header,46,40,len(sections))
  result=sdk.inspect_elf(bytes(header)+payload+b''.join(sections),board)
  self.assertEqual(result['flashBytes'],270000);self.assertEqual(result['staticRamBytes'],21000)
  sections[-1]=struct.pack('<10I',0,8,3,0x3fffb000,0,8192,0,0,4,0)
  with self.assertRaisesRegex(ValueError,'crosses the DRAM bank'):
   sdk.inspect_elf(bytes(header)+payload+b''.join(sections),board)
 def test_esp32_flash_dummy_sections_do_not_consume_data_ram(self):
  for target in ('esp32','esp32-c3','esp32-s3'):
   board=sdk.CONFIG['boards'][target];header=bytearray(52);header[:6]=b'\x7fELF\x01\x01'
   struct.pack_into('<H',header,18,board['machine'])
   flash=0x3f400020 if target=='esp32' else 0x3c000020
   payload=bytes(8256);offset=52+len(payload);sections=[]
   for kind,flags,address,position,length in [(1,3,flash,52,8192),(8,3,flash+8192,0,196608),
      (1,2,board['ramOrigin'],8244,64),(8,3,board['ramOrigin']+64,0,4096)]:
    sections.append(struct.pack('<10I',0,kind,flags,address,position,length,0,0,4,0))
   struct.pack_into('<I',header,32,offset);struct.pack_into('<HH',header,46,40,len(sections))
   result=sdk.inspect_elf(bytes(header)+payload+b''.join(sections),board)
   self.assertEqual(result['flashBytes'],8256,target)
   self.assertEqual(result['staticRamBytes'],4160,target)
   self.assertEqual(result['staticRamLimitBytes'],min(board['ram'],board['ramLength'])-4096,target)

unittest.main(argv=['sdk-package'],verbosity=2)
`;

test('SDK packages retain complete flash layouts and reject missing or overlapping images', () => {
    const result = spawnSync('python3', ['-c', checks], {cwd: root, encoding: 'utf8', timeout: 10000});
    assert.equal(result.status, 0, result.stdout + result.stderr);
});
