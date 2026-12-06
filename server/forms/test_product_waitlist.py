"""Product waitlist regression tests with synthetic addresses and provider replies."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
import json
import sqlite3
import tempfile
import unittest

from test_wish_server import COPY, LIVE, ORIGIN, server


class ProductWaitlistTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.site = Path(self.temporary.name) / 'site'
        self.site.mkdir()
        copy = {
            **COPY,
            'product_version': '2026-11-30',
            'consents': {
                **COPY['consents'],
                'product_waitlist': 'Одно письмо, когда {product} для {gen} появится на Ozon.',
            },
        }
        (self.site / 'launch-copy.json').write_text(json.dumps(copy), encoding='utf-8')
        plants = [
            {'slug': 'anthurium', 'name': 'антуриум', 'gen': 'антуриума',
             'availability': {'box': 'soon', 'soil': 'soon'}},
            {'slug': 'ficus', 'name': 'фикус', 'gen': 'фикуса',
             'availability': {'box': 'available', 'soil': 'soon'}},
        ]
        self.plants_path = self.site / 'plants.json'
        self.plants_path.write_text(json.dumps(plants), encoding='utf-8')
        self.db = Path(self.temporary.name) / 'contacts.sqlite3'
        self.calls = []
        self.fail_provider = False
        self.app = server.Receiver(
            self.site, self.db, env={}, transport=self.transport, plants_path=self.plants_path,
        )

    def transport(self, url, headers, payload, timeout):
        self.calls.append(payload)
        if self.fail_provider:
            raise TimeoutError()
        return {}

    def post(self, plant='anthurium', format='box', app=None, **overrides):
        data = {
            'email': 'plant@example.test',
            'consent_pdn': True,
            'consent_mail': True,
            'consent_version': '2026-11-30',
            'plant_slug': plant,
            'format': format,
        }
        data.update(overrides)
        body = json.dumps(data).encode()
        headers = {'Origin': ORIGIN, 'Content-Type': 'application/json',
                   'Content-Length': str(len(body))}
        return (app or self.app).handle(
            'POST', '/api/waitlist/product', headers, body, '192.0.2.10')

    def records(self):
        with closing(sqlite3.connect(self.db)) as db:
            return db.execute('''SELECT p.plant_slug, p.product_format, c.mail_text
                FROM consent_records c JOIN product_requests p USING(request_id)''').fetchall()

    def live(self, configured=True):
        env = dict(LIVE)
        if configured:
            env['ZAZEMLI_SENDSAY_PRODUCTS_FIELD'] = 'custom.requestedProducts'
        return server.Receiver(
            self.site, self.db, env=env, transport=self.transport, plants_path=self.plants_path,
        )

    def test_same_email_distinguishes_formats_and_repeat_is_idempotent(self):
        self.assertEqual(self.post(format='box')[0], 202)
        self.assertEqual(self.post(format='soil')[0], 202)
        again = self.post(format='box')
        self.assertTrue(again[1]['duplicate'])
        rows = self.records()
        self.assertEqual(len(rows), 2)
        self.assertEqual({row[:2] for row in rows},
                         {('anthurium', 'box'), ('anthurium', 'soil')})
        self.assertTrue(any('бокс для антуриума' in row[2] for row in rows))
        self.assertTrue(any('грунт для антуриума' in row[2] for row in rows))
        self.assertEqual(self.calls, [])

    def test_concurrent_repeat_creates_one_consent(self):
        with ThreadPoolExecutor(max_workers=2) as pool:
            outcomes = list(pool.map(lambda _: self.post(), range(2)))
        self.assertTrue(all(result[0] == 202 for result in outcomes))
        self.assertEqual(sum(bool(result[1].get('duplicate')) for result in outcomes), 1)
        self.assertEqual(len(self.records()), 1)

    def test_available_unknown_or_unconsented_products_are_rejected(self):
        for args in ({'plant': 'ficus', 'format': 'box'},
                     {'plant': 'missing'}, {'format': 'other'},
                     {'consent_mail': False}, {'consent_pdn': False},
                     {'consent_version': '2026-11-16'}):
            with self.subTest(args=args):
                self.assertEqual(self.post(**args)[0], 400)
        self.assertEqual(self.records(), [])

    def test_live_retains_all_requested_products(self):
        app = self.live()
        self.assertEqual(self.post(format='soil', app=app)[0], 201)
        self.assertEqual(self.post(format='box', app=app)[0], 201)
        products = [value for key, action, value in self.calls[-1]['datakey']
                    if key == 'custom.requestedProducts']
        self.assertEqual(json.loads(products[0]),
                         ['box:anthurium', 'soil:anthurium'])
        self.assertEqual(len(self.calls), 2)
        self.assertTrue(self.post(format='box', app=app)[1]['duplicate'])
        self.assertEqual(len(self.calls), 2)

    def test_live_needs_product_segmentation_field(self):
        self.assertEqual(self.post(app=self.live(configured=False))[0], 503)
        self.assertEqual(self.records(), [])
        self.assertEqual(self.calls, [])

    def test_failed_provider_can_be_retried_and_sync_due_recovers(self):
        app = self.live()
        self.fail_provider = True
        self.assertEqual(self.post(app=app)[0], 503)
        with closing(sqlite3.connect(self.db)) as db, db:
            db.execute('UPDATE provider_jobs SET next_at=0')
        self.fail_provider = False
        restarted = self.live()
        restarted.sync_due()
        products = [value for key, action, value in self.calls[-1]['datakey']
                    if key == 'custom.requestedProducts']
        self.assertEqual(json.loads(products[0]), ['box:anthurium'])
        again = self.post(app=restarted)
        self.assertEqual(again[0], 201)
        self.assertTrue(again[1]['duplicate'])
        self.assertEqual(len(self.records()), 1)
        self.assertEqual(len(self.calls), 2)


if __name__ == '__main__':
    unittest.main()
