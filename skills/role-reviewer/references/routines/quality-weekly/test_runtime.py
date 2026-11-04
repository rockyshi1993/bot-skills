"""Requirement tests use temporary roots only; never the live reviewer run database."""
import concurrent.futures
import datetime as dt
import json
from pathlib import Path
import tempfile
import unittest
from runtime import BJT, Store, digest, period, stamp, summarize


class WeeklyTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        base = self.root / 'data/quality-weekly'
        base.mkdir(parents=True)
        (base / 'config.json').write_text(json.dumps({'taskKey': 'reviewer.quality-weekly', 'timezone': 'Asia/Shanghai',
            'firstDueAt': '2026-11-06T17:30:00+08:00', 'threadId': 'test-own', 'reviewPeerThreadIds': ['test-peer']}), encoding='utf-8')
        (base / 'opinions.json').write_text(json.dumps({'schemaVersion': 1, 'coverage': 'unknown', 'opinions': []}), encoding='utf-8')
        self.store = Store(self.root)
        self.now = stamp('2026-11-06T17:30:00+08:00')
        self.end = self.now.isoformat()
        self.file = self.root / 'outputs/quality-weekly/2026-11-06.md'
        self.file.parent.mkdir(parents=True)
        self.file.write_text('test-only weekly artifact', encoding='utf-8')

    def opinion(self, number, adoption=None, opinion=None, at='2026-11-05T10:00:00+08:00'):
        events = []
        for kind, value in [('adoption', adoption), ('opinion', opinion)]:
            if value:
                events.append({'at': at, 'kind': kind, 'value': value, 'evidence': ['test-only receipt']})
        return {'id': str(number), 'reviewRef': 'test-only review', 'raisedAt': '2026-11-04T10:00:00+08:00', 'events': events}

    def summary(self, opinions):
        return summarize({'schemaVersion': 1, 'opinions': opinions}, self.now - dt.timedelta(days=7), self.now)

    def claim(self):
        return self.store.claim(self.now)['run']['owner']

    def generated(self, owner):
        return self.store.update(self.now, self.end, owner, 'generated', str(self.file))

    def review(self):
        return {'kind': 'review-receipt', 'peerThreadId': 'test-peer', 'requestRef': 'test-only request',
                'responseRef': 'test-only response', 'grade': 'full', 'verdict': 'pass', 'artifactSha256': digest(self.file)}

    def pending(self, owner):
        self.generated(owner)
        return self.store.update(self.now, self.end, owner, 'delivery-pending', evidence=self.review())

    def test_no_denominator_is_unknown_not_zero(self):
        result = self.summary([self.opinion(1), self.opinion(2, 'pending')])
        self.assertIsNone(result['adoptionRate'])
        self.assertEqual(result['counts']['unknown'], 1)
        self.assertIsNone(self.summary([])['adoptionRate'])

    def test_rate_excludes_withdrawn_and_unresolved(self):
        result = self.summary([self.opinion(1, 'accepted'), self.opinion(2, 'declined'),
                               self.opinion(3, 'accepted', 'withdrawn'), self.opinion(4, 'pending'), self.opinion(5, 'accepted', 'overturned')])
        self.assertEqual(result['adoptionRate'], 0.5)
        self.assertEqual(result['adoptionDenominator'], 2)
        self.assertEqual(result['counts']['withdrawn'], 1)
        self.assertEqual(result['counts']['overturned'], 1)

    def test_future_feedback_is_not_applied_to_closed_window(self):
        result = self.summary([self.opinion(1, 'accepted', at='2026-11-06T17:31:00+08:00')])
        self.assertEqual(result['counts']['unknown'], 1)

    def test_unsupported_feedback_and_duplicate_ids_rejected(self):
        row = self.opinion(1, 'accepted')
        row['events'][0]['evidence'] = []
        with self.assertRaises(ValueError):
            self.summary([row])
        with self.assertRaises(ValueError):
            self.summary([self.opinion(1), self.opinion(1)])

    def test_friday_boundary_and_read_only_status(self):
        earlier = self.now - dt.timedelta(seconds=1)
        self.assertLess(period(earlier), self.now)
        self.assertFalse(self.store.status(earlier)['due'])
        self.assertFalse(self.store.db.exists())
        self.assertFalse(self.store.claim(earlier)['acquired'])

    def test_atomic_claim_has_one_owner(self):
        with self.store.connection():
            pass
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            results = list(pool.map(lambda _: Store(self.root).claim(self.now), range(4)))
        self.assertEqual(sum(x['acquired'] for x in results), 1)

    def test_expired_claim_recovers_and_fences_old_owner(self):
        old = self.claim()
        later = self.now + dt.timedelta(minutes=16)
        new = Store(self.root).claim(later)['run']
        self.assertEqual(new['attempt'], 2)
        with self.assertRaises(ValueError):
            self.store.update(later, self.end, old, 'generated', str(self.file))
        self.store.update(later, self.end, new['owner'], 'generated', str(self.file))

    def test_after_activation_missed_period_can_resume(self):
        later = self.now + dt.timedelta(weeks=2)
        self.assertIn(self.end, self.store.status(later)['missingAfterActivation'])
        self.assertTrue(self.store.claim(later, self.end)['acquired'])
        self.assertFalse(self.store.claim(later, '2026-10-30T17:30:00+08:00')['acquired'])
        recovered_view = self.store.status(later, self.end)
        self.assertEqual(recovered_view['metrics']['window']['endExclusive'], self.end)
        self.assertFalse(recovered_view['preview'])

    def test_generated_artifact_reused_after_reclaim(self):
        owner = self.claim()
        row = self.generated(owner)
        later = self.now + dt.timedelta(minutes=16)
        recovered = self.store.claim(later)['run']
        self.assertEqual(recovered['stage'], 'generated')
        self.assertEqual(recovered['artifact'], row['artifact'])

    def test_hash_change_and_self_review_rejected(self):
        owner = self.claim()
        self.generated(owner)
        proof = self.review()
        proof['peerThreadId'] = 'test-own'
        with self.assertRaises(ValueError):
            self.store.update(self.now, self.end, owner, 'delivery-pending', evidence=proof)
        proof = self.review()
        self.file.write_text('changed test-only version', encoding='utf-8')
        with self.assertRaises(ValueError):
            self.store.update(self.now, self.end, owner, 'delivery-pending', evidence=proof)

    def test_timeout_requires_real_elapsed_time(self):
        owner = self.claim()
        self.generated(owner)
        proof = self.review()
        proof.update(kind='review-timeout', sentAt=self.now.isoformat(), continuationReason='test-only decision')
        with self.assertRaises(ValueError):
            self.store.update(self.now, self.end, owner, 'delivery-pending', evidence=proof)

    def test_pending_delivery_does_not_resend_and_needs_matching_evidence(self):
        owner = self.claim()
        self.pending(owner)
        self.assertEqual(self.store.claim(self.now + dt.timedelta(hours=1))['reason'], 'delivery-pending')
        with self.assertRaises(ValueError):
            self.store.update(self.now, self.end, owner, 'delivered', evidence={'messageId': 'test-only'})
        proof = {'kind': 'chat-message', 'messageId': 'test-only reply', 'threadId': 'test-own', 'artifactSha256': digest(self.file)}
        self.store.update(self.now + dt.timedelta(hours=1), self.end, owner, 'delivered', evidence=proof)
        self.assertEqual(self.store.claim(self.now + dt.timedelta(hours=2))['reason'], 'delivered')

    def test_synthetic_evidence_is_rejected(self):
        owner = self.claim()
        self.generated(owner)
        proof = self.review()
        proof['synthetic'] = True
        with self.assertRaises(ValueError):
            self.store.update(self.now, self.end, owner, 'delivery-pending', evidence=proof)

    def test_empty_and_non_string_message_ids_cannot_reconcile_delivery(self):
        owner = self.claim()
        self.pending(owner)
        for bad_id in ['', '   ', 7, {}, None, True]:
            proof = {'kind': 'chat-message', 'messageId': bad_id, 'threadId': 'test-own', 'artifactSha256': digest(self.file)}
            with self.assertRaises(ValueError):
                self.store.update(self.now, self.end, owner, 'delivered', evidence=proof)
            self.assertEqual(self.store.status(self.now)['runs'][0]['stage'], 'delivery-pending')
        good = {'kind': 'chat-message', 'messageId': 'test-only-real-shaped-id', 'threadId': 'test-own', 'artifactSha256': digest(self.file)}
        self.store.update(self.now, self.end, owner, 'delivered', evidence=good)


if __name__ == '__main__':
    unittest.main()
