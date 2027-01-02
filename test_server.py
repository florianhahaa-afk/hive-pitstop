"""Run with python -m unittest. No existing data or credentials required."""
import json
from pathlib import Path
import tempfile
import threading
import time
import unittest
from http.client import HTTPConnection

import server


class TestBoard(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.file = Path(tmp.name) / 'board.json'
        self.board = json.loads(Path(__file__).with_name('example.json').read_text(encoding='utf8'))
        self.file.write_text(json.dumps(self.board), encoding='utf8')
        self.http = server.create(self.file, port=0)
        threading.Thread(target=self.http.serve_forever, kwargs={'poll_interval': .02}, daemon=True).start()
        self.addCleanup(self.http.server_close)
        self.addCleanup(self.http.shutdown)

    def get(self, url='/state', **extra):
        conn = HTTPConnection(*self.http.server_address, timeout=3)
        headers = {'X-Board': '1', **extra}
        try:
            conn.request('GET', url, headers=headers)
            res = conn.getresponse()
            return res.status, res.read()
        finally:
            conn.close()

    def test_round_trip(self):
        code, data = self.get()
        self.assertEqual(code, 200)
        self.assertEqual(json.loads(data)['team'], self.board)
        self.assertEqual(self.get('/')[0], 200)
        self.assertEqual(self.get('/art/pit.webp')[0], 200)

    def test_not_a_directory_server(self):
        for path in ['/server.py', '/board.json', '/../example.json', '/art/../server.py']:
            self.assertEqual(self.get(path)[0], 404)
        for header in [{'Host': 'other.invalid'}, {'X-Board': ''}, {'Sec-Fetch-Site': 'cross-site'}]:
            self.assertEqual(self.get(**header)[0], 403)

    def test_invalid_is_never_echoed(self):
        for bad in [dict(command='CANARY'), dict(step='CANARY'), dict(name='<CANARY>')]:
            self.file.write_text(json.dumps([{**self.board[0], **bad}]), encoding='utf8')
            code, data = self.get()
            self.assertEqual(code, 503)
            self.assertNotIn(b'CANARY', data)

    def test_info_is_strict(self):
        info = dict(line='2 Abos', note='Ö ok', plan=[dict(time='07:41', text='Zahlen', state='next')],
                    stats=[dict(label='Abos', value='2')], top=[dict(label='Folge 9', value='89')])
        self.assertTrue(server.valid_team([{**self.board[0], 'info': info}]))
        for bad in [dict(x='1'), dict(line=''), dict(line='a\nb'), dict(note='x' * 141), dict(stats=[dict(label='a')]),
                    dict(stats=[dict(label='a', value=2)]), dict(top=info['top'] * 9), dict(plan='x'),
                    dict(plan=[dict(time='7:41', text='a', state='next')]), dict(plan=[dict(time='07:41', text='a', state='x')]), []]:
            self.assertFalse(server.valid_team([{**self.board[0], 'info': bad}]), bad)

    def test_subagents_and_blockers(self):
        boss = self.board[0]['name']
        helper = dict(name='Helper 1', room='code', project='Orbit', step='read', parent=boss)
        good = [*self.board, helper, {**self.board[0], 'name': 'Helper 2', 'parent': boss.upper()}]
        good[5] = {**good[5], 'blocked': 2}
        self.assertTrue(server.valid_team(good))
        self.assertFalse(server.valid_team([helper]), 'parent must exist')
        self.assertFalse(server.valid_team([*self.board, helper, {**helper, 'name': 'Deep', 'parent': 'Helper 1'}]))
        self.assertFalse(server.valid_team([*self.board, *({**helper, 'name': f'H{i}'} for i in range(6))]))
        for bad in (-1, True, '2', 1000, 1.5):
            self.assertFalse(server.valid_team([{**self.board[0], 'blocked': bad}]))
        self.assertFalse(server.valid_team([{**self.board[0], 'parent': '<x>'}]))

    def test_expiry(self):
        self.assertIsNone(server.snapshot(self.file, time.time()+31))
        self.assertIsNone(server.snapshot(self.file, time.time()-2))

    def test_duplicates_and_bounds(self):
        for bad in [[], self.board*8, [self.board[0]]*2, [{}], None, ['x']]:
            self.file.write_text(json.dumps(bad), encoding='utf8')
            self.assertEqual(self.get()[0], 503)
        self.file.write_bytes(b' ' * 17000)
        self.assertEqual(self.get()[0], 503)
