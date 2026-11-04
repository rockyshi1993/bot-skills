"""Private weekly-review metrics and resumable run records; Python standard library only."""
import argparse
from contextlib import closing, contextmanager
import datetime as dt
import hashlib
import json
from pathlib import Path
import sqlite3
import uuid

BJT = dt.timezone(dt.timedelta(hours=8))
KEY = 'reviewer.quality-weekly'
LEASE = dt.timedelta(minutes=15)


def stamp(value):
    parsed = dt.datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        raise ValueError('Timestamp requires an explicit offset')
    return parsed.astimezone(BJT)


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def has_message_id(evidence):
    return isinstance(evidence.get('messageId'), str) and bool(evidence['messageId'].strip())


def period(now):
    now = now.astimezone(BJT)
    end = (now - dt.timedelta(days=(now.weekday() - 4) % 7)).replace(hour=17, minute=30, second=0, microsecond=0)
    return end if end <= now else end - dt.timedelta(days=7)


def summarize(document, start, end):
    if document.get('schemaVersion') != 1 or not isinstance(document.get('opinions'), list):
        raise ValueError('Invalid opinions ledger')
    if len(document['opinions']) > 5000:
        raise ValueError('Ledger exceeds bounded read; batch before continuing')
    counts = dict(total=0, accepted=0, declined=0, pending=0, unknown=0, withdrawn=0, overturned=0, effectsObserved=0)
    ids = set()
    for row in document['opinions']:
        if not row.get('id') or row['id'] in ids or not row.get('reviewRef'):
            raise ValueError('Opinion identity must be unique and traceable')
        ids.add(row['id'])
        raised = stamp(row['raisedAt'])
        values = {'adoption': 'unknown', 'opinion': 'active', 'effect': 'unknown'}
        history = row.get('events', [])
        if not isinstance(history, list) or len(history) > 1000:
            raise ValueError('Invalid or oversized opinion history')
        for event in sorted(history, key=lambda x: stamp(x['at'])):
            kind, value = event['kind'], event['value']
            allowed = {'adoption': {'accepted', 'declined', 'pending', 'unknown'},
                       'opinion': {'active', 'withdrawn', 'overturned'},
                       'effect': {'observed', 'not-observed', 'unknown'}}
            at = stamp(event['at'])
            if kind not in allowed or value not in allowed[kind] or at < raised:
                raise ValueError('Invalid feedback event')
            if value not in {'unknown', 'pending', 'active'} and not event.get('evidence'):
                raise ValueError('Feedback conclusion requires evidence')
            if at < end:
                values[kind] = value
        if not start <= raised < end:
            continue
        counts['total'] += 1
        if values['opinion'] != 'active':
            counts[values['opinion']] += 1
        else:
            counts[values['adoption']] += 1
        counts['effectsObserved'] += int(values['effect'] == 'observed')
    denominator = counts['accepted'] + counts['declined']
    return {'counts': counts, 'adoptionDenominator': denominator,
            'adoptionRate': counts['accepted'] / denominator if denominator else None,
            'coverage': document.get('coverage', 'unknown'),
            'sampleStatus': 'no-structured-samples' if not counts['total'] else 'structured-samples',
            'window': {'start': start.isoformat(), 'endExclusive': end.isoformat()}}


class Store:
    def __init__(self, root):
        if not Path(root).is_absolute():
            raise ValueError('Absolute private root required')
        self.root = Path(root).resolve()
        shared = Path(__file__).resolve().parents[4]
        if self.root == shared or shared in self.root.parents:
            raise ValueError('Private state cannot use shared skills')
        self.base = self.root / 'data' / 'quality-weekly'
        self.config = load(self.base / 'config.json')
        if self.config['taskKey'] != KEY or self.config['timezone'] != 'Asia/Shanghai':
            raise ValueError('Task binding mismatch')
        self.first = stamp(self.config['firstDueAt'])
        if period(self.first) != self.first:
            raise ValueError('firstDueAt must be Friday 17:30 Beijing time')
        self.db = self.base / 'runs.sqlite3'

    @contextmanager
    def connection(self):
        self.base.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(self.db, timeout=5, isolation_level=None)
        conn.row_factory = sqlite3.Row
        try:
            conn.execute('CREATE TABLE IF NOT EXISTS runs (period TEXT PRIMARY KEY, stage TEXT NOT NULL, attempt INTEGER NOT NULL, owner TEXT NOT NULL, leaseUntil TEXT NOT NULL, artifact TEXT, evidence TEXT, updatedAt TEXT NOT NULL)')
            conn.execute('CREATE TABLE IF NOT EXISTS history (seq INTEGER PRIMARY KEY, period TEXT NOT NULL, event TEXT NOT NULL, payload TEXT NOT NULL)')
            with conn:
                yield conn
        finally:
            conn.close()

    def status(self, now, requested=None):
        rows = []
        if self.db.exists():
            with closing(sqlite3.connect(self.db.as_uri() + '?mode=ro', uri=True)) as conn:
                conn.row_factory = sqlite3.Row
                rows = [dict(x) for x in conn.execute('SELECT * FROM runs ORDER BY period DESC LIMIT 20')]
        due = period(now)
        end = stamp(requested) if requested else max(due, self.first)
        if period(end) != end or end < self.first or end > max(due, self.first):
            raise ValueError('Invalid status period')
        metrics = summarize(load(self.base / 'opinions.json'), end - dt.timedelta(days=7), min(end, now))
        known = {x['period'] for x in rows}
        count = max(0, (due - self.first).days // 7 + 1)
        missing = [(self.first + dt.timedelta(weeks=i)).isoformat() for i in range(min(count, 12))
                   if (self.first + dt.timedelta(weeks=i)).isoformat() not in known]
        return {'taskKey': KEY, 'due': due >= self.first, 'period': end.isoformat(), 'preview': now < end,
                'metrics': metrics, 'runs': rows, 'missingAfterActivation': missing,
                'needsBatchedHistoryRead': count > 12, 'historyBeforeActivation': 'unknown-do-not-backfill'}

    def claim(self, now, requested=None, owner=None):
        due = period(now)
        target = stamp(requested) if requested else due
        if target < self.first or target > due or period(target) != target:
            return {'acquired': False, 'reason': 'not-due'}
        with self.connection() as conn:
            conn.execute('BEGIN IMMEDIATE')
            row = conn.execute('SELECT * FROM runs WHERE period=?', (target.isoformat(),)).fetchone()
            if not row and target != due and (not requested or due - target >= dt.timedelta(weeks=12)):
                conn.rollback()
                return {'acquired': False, 'reason': 'no-historical-backfill'}
            if row and row['stage'] in {'delivered', 'delivery-pending'}:
                conn.rollback()
                return {'acquired': False, 'reason': row['stage'], 'run': dict(row)}
            if row and stamp(row['leaseUntil']) > now and row['owner'] != owner:
                conn.rollback()
                return {'acquired': False, 'reason': 'busy'}
            attempt = row['attempt'] if row and row['owner'] == owner else (row['attempt'] + 1 if row else 1)
            token = owner if row and row['owner'] == owner else str(uuid.uuid4())
            stage = row['stage'] if row and row['stage'] == 'generated' else 'claimed'
            conn.execute('INSERT INTO runs VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(period) DO UPDATE SET stage=excluded.stage,attempt=excluded.attempt,owner=excluded.owner,leaseUntil=excluded.leaseUntil,updatedAt=excluded.updatedAt',
                         (target.isoformat(), stage, attempt, token, (now + LEASE).isoformat(), None, None, now.isoformat()))
            conn.execute('INSERT INTO history(period,event,payload) VALUES (?,?,?)', (target.isoformat(), 'claim', json.dumps({'attempt': attempt, 'owner': token})))
            conn.commit()
            return {'acquired': True, 'run': dict(conn.execute('SELECT * FROM runs WHERE period=?', (target.isoformat(),)).fetchone())}

    def artifact(self, relative):
        file = (self.root / relative).resolve()
        if not file.is_relative_to((self.root / 'outputs' / 'quality-weekly').resolve()) or not file.is_file():
            raise ValueError('Existing weekly output required inside outputs/quality-weekly')
        return {'path': str(file.relative_to(self.root)), 'sha256': digest(file)}

    def update(self, now, target, owner, stage, artifact=None, evidence=None):
        with self.connection() as conn:
            conn.execute('BEGIN IMMEDIATE')
            row = conn.execute('SELECT * FROM runs WHERE period=?', (stamp(target).isoformat(),)).fetchone()
            if not row or row['owner'] != owner:
                raise ValueError('Stale or missing owner')
            if row['stage'] == 'delivered':
                raise ValueError('Delivered period is immutable')
            if stage != 'delivered' and stamp(row['leaseUntil']) <= now:
                raise ValueError('Lease expired; reacquire or renew before mutation')
            frozen = json.loads(row['artifact']) if row['artifact'] else None
            if stage == 'generated':
                if row['stage'] not in {'claimed', 'generated'}:
                    raise ValueError('Cannot generate in this state')
                frozen = self.artifact(artifact)
            elif stage == 'delivery-pending':
                if row['stage'] != 'generated' or not frozen or self.artifact(frozen['path']) != frozen:
                    raise ValueError('Missing or changed generated artifact')
                self.check_review(evidence, frozen, now)
            elif stage == 'delivered':
                if row['stage'] != 'delivery-pending' or not frozen or self.artifact(frozen['path']) != frozen:
                    raise ValueError('Delivery reconciliation requires the unchanged pending artifact')
                if not evidence or evidence.get('kind') != 'chat-message' or not has_message_id(evidence) or evidence.get('threadId') != self.config['threadId'] or evidence.get('artifactSha256') != frozen['sha256']:
                    raise ValueError('Actual matching chat delivery evidence required')
            elif stage == 'blocked':
                if row['stage'] not in {'claimed', 'generated'} or not evidence or not evidence.get('reason'):
                    raise ValueError('Blocked state requires a reason and cannot reset uncertain delivery')
            else:
                raise ValueError('Unknown stage')
            if evidence and evidence.get('synthetic'):
                raise ValueError('Synthetic evidence cannot enter live run state')
            lease = now if stage in {'blocked', 'delivered'} else now + LEASE
            conn.execute('UPDATE runs SET stage=?,artifact=?,evidence=?,leaseUntil=?,updatedAt=? WHERE period=? AND owner=?',
                         (stage, json.dumps(frozen), json.dumps(evidence), lease.isoformat(), now.isoformat(), row['period'], owner))
            conn.execute('INSERT INTO history(period,event,payload) VALUES (?,?,?)', (row['period'], stage, json.dumps({'artifact': frozen, 'evidence': evidence})))
            conn.commit()
            return dict(conn.execute('SELECT * FROM runs WHERE period=?', (row['period'],)).fetchone())

    def check_review(self, proof, artifact, now):
        if not proof or proof.get('artifactSha256') != artifact['sha256'] or proof.get('peerThreadId') not in self.config['reviewPeerThreadIds']:
            raise ValueError('Version-matched independent review evidence required')
        grade = proof.get('grade')
        if grade not in {'quick', 'full'} or not proof.get('requestRef'):
            raise ValueError('Review grade and real request evidence required')
        if proof.get('kind') == 'review-receipt':
            if not proof.get('responseRef') or proof.get('verdict') != 'pass':
                raise ValueError('A passing independent review receipt is required')
        elif proof.get('kind') == 'review-timeout':
            minimum = dt.timedelta(minutes=15 if grade == 'quick' else 120)
            if now - stamp(proof['sentAt']) < minimum or not proof.get('continuationReason'):
                raise ValueError('Review timeout has not elapsed or lacks owner judgement')
        else:
            raise ValueError('Unknown independent review evidence')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', required=True)
    parser.add_argument('command', choices=['status', 'init', 'claim', 'generated', 'delivery-pending', 'delivered', 'blocked'])
    parser.add_argument('--period')
    parser.add_argument('--owner')
    parser.add_argument('--artifact')
    parser.add_argument('--evidence')
    args = parser.parse_args()
    store, now = Store(args.root), dt.datetime.now(BJT)
    if args.command == 'status':
        result = store.status(now, args.period)
    elif args.command == 'init':
        with store.connection():
            pass
        result = {'initialized': True, 'productionRunsCreated': 0}
    elif args.command == 'claim':
        result = store.claim(now, args.period, args.owner)
    else:
        result = store.update(now, args.period, args.owner, args.command, args.artifact, load(args.evidence) if args.evidence else None)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
