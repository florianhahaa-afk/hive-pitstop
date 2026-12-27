"""Local setup and diagnostics for the Building HIVE Agent (Python 3.10+)."""
import argparse
import json
import sys
import tempfile
import threading
import time
from http.client import HTTPConnection, HTTPException
from pathlib import Path

import server

REPORT = server.ROOT / 'local' / 'hive-report.json'


def report(members):
    fields = ('name', 'room', 'project', 'step')
    team = [dict(zip(fields, row, strict=True)) for row in members]
    if not server.valid_team(team):
        raise ValueError('Use 1-7 distinct public aliases, valid labels, rooms and steps; see README.md')
    folder = REPORT.parent
    if folder.resolve() != folder or REPORT.is_symlink():
        raise ValueError('refusing a redirected report path')
    folder.mkdir(mode=0o700, exist_ok=True)
    if REPORT.exists() and not server.snapshot(REPORT, REPORT.lstat().st_mtime):
        raise ValueError('refusing to replace unrecognized data in the reserved report file')
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        staged = Path(temp) / 'new.json'
        staged.write_text(json.dumps(team), encoding='utf-8')
        staged.replace(REPORT)
    print(f'Reported {len(team)} member(s) once; expires after 30 seconds')


def fetch(port, path, limit, expected=200):
    # Never use a proxy, follow a redirect, or print an untrusted response.
    conn = HTTPConnection('127.0.0.1', port, timeout=3)
    try:
        conn.request('GET', path, headers={'X-Board': '1'})
        res = conn.getresponse()
        if res.status != expected:
            raise ValueError(f'{path}: HTTP {res.status}, expected {expected}')
        return res.read(limit + 1)
    finally:
        conn.close()


def assets(port):
    for path, name in server.FILES.items():
        expected = (server.ROOT / name).read_bytes()
        if not expected or fetch(port, path, len(expected)) != expected:
            raise ValueError(f'{name}: missing, empty or different from installed viewer')


def check_team(port, team):
    result = json.loads(fetch(port, '/state', 16384))
    if (not isinstance(result, dict) or result.get('team') != team or
            type(result.get('ttl')) is not int or not 0 < result['ttl'] <= 30000):
        raise ValueError('Live state differs from the selected snapshot; check source and retry')


def doctor():
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / 'probe.json'
        with server.create(source, port=0) as board:
            thread = threading.Thread(target=board.serve_forever, args=(0.05,))
            thread.start()
            try:
                port = board.server_port
                assets(port)
                for step in ('test', 'idle'):
                    team = [dict(name='Probe', project='Setup', room='qa', step=step)]
                    source.write_text(json.dumps(team), encoding='utf-8')
                    check_team(port, team)
                source.unlink()
                fetch(port, '/state', 0, expected=503)
            finally:
                board.shutdown()
                thread.join()
    print('Local self-test OK: assets, test -> idle -> no data (temporary source only)')


def check(source, port=8765):
    current = server.snapshot(source, time.time())
    if not current:
        raise ValueError('Need a fresh, valid snapshot from the writer (less than 30 seconds old)')
    assets(port)
    check_team(port, current['team'])
    return len(current['team'])


def serve(source):
    try:
        board = server.create(source)
    except OSError as exc:
        raise ValueError('Cannot bind 127.0.0.1:8765; check for an existing viewer. '
                         'Do not stop unrelated processes.') from exc
    with board:
        print('Open http://127.0.0.1:8765/#live — Ctrl+C to stop', flush=True)
        try:
            board.serve_forever()
        except KeyboardInterrupt:
            pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    commands.add_parser('doctor', help='test a temporary board on a free loopback port')
    writer = commands.add_parser('report', help='replace the complete built-in snapshot once')
    writer.add_argument('--member', action='append', nargs=4, required=True,
                        metavar=('NAME', 'ROOM', 'PROJECT', 'STEP'))
    for command, hint in [('serve', 'start the local viewer'), ('check', 'compare viewer and source')]:
        sub = commands.add_parser(command, help=hint)
        sub.add_argument('--source', type=Path, help='dedicated JSON file instead of built-in reports')
    args = parser.parse_args()
    try:
        if args.command == 'doctor':
            doctor()
        elif args.command == 'report':
            report(args.member)
        else:
            source = args.source or REPORT
            if source.is_symlink() or (not args.source and REPORT.parent.resolve() != REPORT.parent):
                raise ValueError('Use a regular file, not a redirected report path')
            if args.source and not source.is_file():
                raise ValueError('Choose an existing regular file for your dedicated JSON snapshot')
            if args.command == 'serve':
                serve(source)
            else:
                print(f'Live HTTP OK: viewer assets and {check(source)} member(s) match the fresh source')
    except (OSError, ValueError, HTTPException) as exc:
        sys.exit(f'HIVE: {exc}')


if __name__ == '__main__':
    main()
