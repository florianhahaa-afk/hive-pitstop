"""Optional loopback viewer for one explicitly selected, trusted status file."""
import argparse
import json
import os
import re
import stat
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ROOMS = ('code', 'research', 'lead', 'write', 'qa', 'kanban', 'vault')
STEPS = ('idle', 'read', 'plan', 'build', 'write', 'test', 'review', 'sort', 'link')
PLAN = ('done', 'running', 'next', 'open', 'missed', 'failed')
KEYS = {'name', 'room', 'project', 'step'}
FILES = {'/': 'index.html', '/style.css': 'style.css', '/app.js': 'app.js', '/extras.js': 'extras.js', '/bar.js': 'bar.js', '/gestures.js': 'gestures.js',
         **{f'/art/{s}.webp': f'art/{s}.webp' for s in (*ROOMS, 'pit')}}
MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript',
        '.css': 'text/css', '.webp': 'image/webp'}


def label(value):
    return isinstance(value, str) and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9 _-]{0,31}', value) and value == value.strip()


def line(value, size=90):
    return isinstance(value, str) and 0 < len(value) <= size and value.isprintable()


def valid_info(info):
    """Optional day plan and figures for one office. Display text only, strict shape."""
    if not isinstance(info, dict) or not set(info) <= {'line', 'note', 'plan', 'stats', 'top'}:
        return False
    if any(key in info and not line(info[key], 140) for key in ('line', 'note')):
        return False
    for key, fields in (('plan', {'time', 'text', 'state'}), ('stats', {'label', 'value'}), ('top', {'label', 'value'})):
        rows = info.get(key, [])
        if not isinstance(rows, list) or len(rows) > 8:
            return False
        if not all(isinstance(r, dict) and set(r) == fields and all(line(v) for v in r.values()) for r in rows):
            return False
    return all(r['state'] in PLAN and re.fullmatch(r'[0-2][0-9]:[0-5][0-9]', r['time']) for r in info.get('plan', []))


def valid_team(team):
    if not isinstance(team, list) or not 1 <= len(team) <= 12:
        return False
    seen = set()
    members = {}
    for row in team:
        if not isinstance(row, dict) or not KEYS <= set(row) <= KEYS | {'parent', 'blocked', 'info'}:
            return False
        if 'info' in row and not valid_info(row['info']):
            return False
        if 'parent' in row and not label(row['parent']):
            return False
        if 'blocked' in row and (type(row['blocked']) is not int or not 0 <= row['blocked'] <= 999):
            return False
        if not label(row['name']) or not label(row['project']):
            return False
        if row['room'] not in ROOMS or row['step'] not in STEPS:
            return False
        key = row['name'].lower()
        if key in seen:
            return False
        seen.add(key)
        members[key] = row
    # Up to seven regular members; every subagent must belong to one of them.
    regular = {key for key, row in members.items() if 'parent' not in row}
    return 1 <= len(regular) <= 7 and all(
        row['parent'].lower() in regular for row in members.values() if 'parent' in row)


def snapshot(path, now):
    """Publish only the small display contract. Invalid or expired means unavailable."""
    try:
        if not stat.S_ISREG(path.lstat().st_mode):
            return None
        with path.open('rb') as stream:
            age = now - os.fstat(stream.fileno()).st_mtime
            raw = stream.read(16385)
        if not 0 <= age < 30 or len(raw) > 16384:
            return None
        team = json.loads(raw.decode('utf-8'))
        if not valid_team(team):
            return None
        return {'team': team, 'ttl': int((30 - age) * 1000)}
    except (OSError, ValueError, RecursionError):
        return None


class Board(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, status, data=b'', mime='text/plain'):
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'strict-origin-when-cross-origin')
        self.send_header('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if (self.headers.get('Host') != f'127.0.0.1:{self.server.server_port}' or
                self.headers.get('Sec-Fetch-Site', 'none') not in ('same-origin', 'none')):
            return self.reply(403)
        if self.path == '/state':
            if self.headers.get('X-Board') != '1':
                return self.reply(403)
            result = snapshot(self.server.source, time.time())
            if result is None:
                return self.reply(503)
            return self.reply(200, json.dumps(result).encode(), 'application/json')
        if self.path == '/favicon.ico':
            return self.reply(204)
        if self.path not in FILES:
            return self.reply(404)
        item = ROOT / FILES[self.path]
        if item.resolve() != item or not item.is_file():
            return self.reply(404)
        return self.reply(200, item.read_bytes(), MIME[item.suffix])


def create(source, port=8765):
    http = ThreadingHTTPServer(('127.0.0.1', port), Board)
    http.source = source
    return http


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', type=Path, help='JSON display labels only; no logs or credentials')
    args = parser.parse_args()
    with create(args.file) as server:
        print('Open http://127.0.0.1:8765/#live — Ctrl+C to stop', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
