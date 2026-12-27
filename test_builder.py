"""Exercise the builder through the same CLI the setup agent uses."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path

import server


class TestBuilder(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / 'my board'
        self.root.mkdir()
        self.script = self.root / 'building_hive.py'
        self.assertTrue((server.ROOT / self.script.name).is_file(), 'missing builder CLI')
        for name in [self.script.name, 'server.py', *server.FILES.values()]:
            target = self.root / name
            target.parent.mkdir(exist_ok=True)
            shutil.copyfile(server.ROOT / name, target)

    def cli(self, *args, success=True):
        result = subprocess.run([sys.executable, '-B', self.script, *args],
                                cwd=self.root.parent, capture_output=True, text=True, timeout=10)
        self.assertEqual(result.returncode == 0, success, result.stdout + result.stderr)
        return result.stdout + result.stderr

    def test_doctor(self):
        self.assertIn('test -> idle -> no data', self.cli('doctor'))
        self.assertFalse((self.root / 'local').exists())
        (self.root / 'art/pit.webp').unlink()
        self.assertIn('art/pit.webp', self.cli('doctor', success=False))

    def test_explicit_report(self):
        path = self.root / 'local/hive-report.json'
        self.cli('report', '--member', 'Bad!', 'qa', 'Setup', 'test', success=False)
        self.assertFalse(path.exists())
        args = ['--member', 'Builder', 'qa', 'Setup', 'test']
        self.cli('report', *args, '--member', 'Team B', 'code', 'Work', 'idle')
        team = json.loads(path.read_text(encoding='utf-8'))
        self.assertEqual([r['name'] for r in team], ['Builder', 'Team B'])
        for extra in [['--member', 'builder', 'qa', 'Test', 'idle'],
                      ['--member', 'Other', 'code', 'Test', 'unknown']]:
            self.cli('report', *args, *extra, success=False)
            self.assertEqual(json.loads(path.read_text(encoding='utf-8')), team)
        self.cli('report', *args[:-1], 'idle')
        self.assertEqual(json.loads(path.read_text(encoding='utf-8')), [dict(
            name='Builder', room='qa', project='Setup', step='idle')])

    def test_reject_foreign_file(self):
        path = self.root / 'local/hive-report.json'
        path.parent.mkdir()
        path.write_bytes(b'other data')
        self.assertIn('refusing', self.cli('report', '--member', 'One', 'qa', 'Setup',
                                           'test', success=False))
        self.assertEqual(path.read_bytes(), b'other data')

    def test_check_compares_exact_source_and_rejects_stale(self):
        import building_hive as builder
        self.assertTrue(hasattr(builder, 'check'), 'missing live verification')
        path = self.root / 'local/hive-report.json'
        self.cli('report', '--member', 'One', 'qa', 'Setup', 'test')
        with server.create(path, port=0) as board:
            thread = threading.Thread(target=board.serve_forever, args=(.02,))
            thread.start()
            try:
                self.assertEqual(builder.check(path, board.server_port), 1)
                other = self.root / 'other.json'
                other.write_text(path.read_text().replace('test', 'idle'))
                with self.assertRaisesRegex(ValueError, 'differs'):
                    builder.check(other, board.server_port)
                past = time.time() - 35
                os.utime(path, (past, past))
                past = path.stat().st_mtime
                self.assertIn('fresh', self.cli('check', '--source', path, success=False))
                self.assertEqual(path.stat().st_mtime, past)
            finally:
                board.shutdown()
                thread.join()

    def test_missing_external_source(self):
        self.assertIn('regular file', self.cli('serve', '--source', 'missing.json', success=False))
