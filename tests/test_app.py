import os
import tempfile
import unittest
from datetime import date, timedelta

from analyzer import analyze_expenses, categorize_description, infer_merchant
import server_vault as vault
from app import app


class CategorizerTests(unittest.TestCase):
    def test_known_categories(self):
        self.assertEqual(categorize_description('Swiggy dinner'), 'Food')
        self.assertEqual(categorize_description('Uber cab ride'), 'Travel')
        self.assertEqual(categorize_description('Amazon headphones'), 'Shopping')
        self.assertEqual(categorize_description('Electricity bill'), 'Bills')
        self.assertEqual(categorize_description('Netflix subscription'), 'Entertainment')
        self.assertEqual(categorize_description('Broadband subscription'), 'Bills')
        self.assertEqual(categorize_description('Credit card payment'), 'Bills')
        self.assertEqual(categorize_description('Doctor visit'), 'Health')
        self.assertEqual(categorize_description('Python course'), 'Education')

    def test_new_brands_product_nouns_and_custom_rules(self):
        # Gaming titles & new brands
        self.assertEqual(categorize_description('add 1000 rupees spent on gta6'), 'Entertainment')
        self.assertEqual(categorize_description('bought ps5 game'), 'Entertainment')
        # Exact new brand + item noun
        self.assertEqual(categorize_description('spent 1000 on souled store tshirt'), 'Shopping')
        self.assertEqual(infer_merchant('souled store tshirt'), 'The Souled Store')
        # Completely unseen brand names categorized accurately by product noun!
        self.assertEqual(categorize_description('spent 1200 on randomxyzstore sneakers'), 'Shopping')
        self.assertEqual(categorize_description('bought biryani from chachakitchen'), 'Food')
        self.assertEqual(categorize_description('paid 300 for haircut at bobssalon'), 'Health')
        # User-learned custom rule always wins
        self.assertEqual(categorize_description('paid 50 at Raju Tapri', {'raju tapri': 'Food'}), 'Food')

    def test_fuzzy_typos_and_confidence_scoring(self):
        from analyzer import categorize_with_confidence
        r1 = categorize_with_confidence('swigy dinnr', amount=420)
        self.assertEqual(r1['category'], 'Food')
        self.assertGreater(r1['confidence'], 0.5)
        r2 = categorize_with_confidence('netflx plan', amount=649)
        self.assertEqual(r2['category'], 'Entertainment')
        r3 = categorize_with_confidence('monthly autopay mandate', amount=1200)
        self.assertEqual(r3['category'], 'Bills')
        self.assertIn('reason', r3)

    def test_global_multilingual_suffix_and_income_signals(self):
        from analyzer import categorize_with_confidence
        # Multilingual everyday terms
        self.assertEqual(categorize_description('Supermercado Mercadona'), 'Food')
        self.assertEqual(categorize_description('Boulangerie Paul'), 'Food')
        self.assertEqual(categorize_description('Apotheke Berlin'), 'Health')
        self.assertEqual(categorize_description('Miete Wohnung'), 'Bills')
        self.assertEqual(categorize_description('Sharma Kirana Store'), 'Food')
        self.assertEqual(categorize_description('Bijli bill payment'), 'Bills')
        self.assertEqual(categorize_description('Dawai medical'), 'Health')
        # Completely invented unseen global brands via open-world suffix engine!
        self.assertEqual(categorize_description('Paid at NebulaKitchen'), 'Food')
        self.assertEqual(categorize_description('Order from VelvetWear'), 'Shopping')
        self.assertEqual(categorize_description('Checkup at ApexDental'), 'Health')
        self.assertEqual(categorize_description('Renewal CloudForgeHosting'), 'Bills')
        # Income signal detection
        pay = categorize_with_confidence('ACME Corp Payroll Deposit')
        self.assertEqual(pay['suggested_type'], 'income')

    def test_near_duplicates_within_one_day(self):
        txs = [
            {'type': 'expense', 'amount': 599, 'description': 'Swiggy order 12', 'category': 'Food', 'date': '2026-10-10'},
            {'type': 'expense', 'amount': 599, 'description': 'Swiggy order 12 UPI', 'category': 'Food', 'date': '2026-10-11'},
        ]
        res = analyze_expenses(txs, {})
        self.assertEqual(len(res['duplicates']), 1)

    def test_category_iqr_outlier_detection(self):
        txs = [
            {'type': 'expense', 'amount': 150, 'description': 'Coffee', 'category': 'Food', 'date': '2026-10-01'},
            {'type': 'expense', 'amount': 180, 'description': 'Coffee', 'category': 'Food', 'date': '2026-10-02'},
            {'type': 'expense', 'amount': 160, 'description': 'Coffee', 'category': 'Food', 'date': '2026-10-03'},
            {'type': 'expense', 'amount': 170, 'description': 'Coffee', 'category': 'Food', 'date': '2026-10-04'},
            {'type': 'expense', 'amount': 3200, 'description': 'Fancy Dinner Spike', 'category': 'Food', 'date': '2026-10-05'},
        ]
        res = analyze_expenses(txs, {})
        self.assertTrue(any(a['description'] == 'Fancy Dinner Spike' for a in res['anomalies']))
        self.assertGreater(res['essential_share'], 0)

    def test_large_dataset_10000_rows_fast(self):
        import time
        rows = [
            {'type': 'expense', 'amount': 100 + (i % 500), 'description': f'Purchase {i}', 'category': 'Food', 'date': f'2026-{(i % 12) + 1:02d}-{(i % 28) + 1:02d}'}
            for i in range(10000)
        ]
        t0 = time.perf_counter()
        res = analyze_expenses(rows, {'Food': 50000})
        elapsed = time.perf_counter() - t0
        self.assertEqual(res['transaction_count'], 10000)
        self.assertLess(elapsed, 2.5, f'10k rows took too long: {elapsed:.2f}s')

    def test_word_boundaries_prevent_false_positives(self):
        self.assertEqual(categorize_description('Coca cola bottle'), 'Other')
        self.assertEqual(categorize_description('Business consulting'), 'Other')
        self.assertEqual(categorize_description('Automatic transfer'), 'Other')
        self.assertEqual(infer_merchant('Coca cola'), '')
        self.assertEqual(infer_merchant('Ola ride'), 'Ola')


class AnalyzerTests(unittest.TestCase):
    def test_empty_input(self):
        result = analyze_expenses([], {})
        self.assertEqual(result['total'], 0)
        self.assertEqual(result['health_score']['score'], 0)

    def test_date_range_filtering_and_previous_period(self):
        today = date.today()
        d1 = (today - timedelta(days=2)).isoformat()
        d2 = (today - timedelta(days=10)).isoformat()
        txs = [
            {'type': 'income', 'amount': 50000, 'description': 'Salary', 'category': 'Other', 'date': d1},
            {'type': 'expense', 'amount': 1200, 'description': 'Swiggy dinner', 'category': 'Food', 'date': d1},
            {'type': 'expense', 'amount': 800, 'description': 'Fuel', 'category': 'Travel', 'date': d2},
        ]
        res = analyze_expenses(
            txs, {'Food': 1000, 'Travel': 1000},
            start_date=(today - timedelta(days=4)).isoformat(),
            end_date=today.isoformat(),
            currency_symbol='$',
        )
        self.assertEqual(res['total'], 1200)
        self.assertEqual(res['net_total'], 48800)
        self.assertTrue(any('$200' in a['message'] for a in res['alerts']))

    def test_duplicate_detection_normalizes_whitespace_and_type(self):
        d = date.today().isoformat()
        txs = [
            {'type': 'expense', 'amount': 500, 'description': 'Swiggy dinner', 'category': 'Food', 'date': d},
            {'type': 'expense', 'amount': 500, 'description': '  swiggy   dinner ', 'category': 'Food', 'date': d},
            {'type': 'income', 'amount': 500, 'description': 'Swiggy dinner', 'category': 'Food', 'date': d},
        ]
        res = analyze_expenses(txs, {})
        self.assertEqual(len(res['duplicates']), 1)

    def test_recurring_detection_requires_consistency(self):
        today = date.today()
        txs = [
            {'type': 'expense', 'amount': 200, 'description': 'Swiggy', 'category': 'Food', 'date': (today - timedelta(days=1)).isoformat()},
            {'type': 'expense', 'amount': 1200, 'description': 'Swiggy', 'category': 'Food', 'date': (today - timedelta(days=10)).isoformat()},
            {'type': 'expense', 'amount': 649, 'description': 'Netflix', 'category': 'Entertainment', 'date': (today - timedelta(days=2)).isoformat()},
            {'type': 'expense', 'amount': 649, 'description': 'Netflix', 'category': 'Entertainment', 'date': (today - timedelta(days=32)).isoformat()},
        ]
        res = analyze_expenses(txs, {})
        names = [r['name'] for r in res['detected_recurring']]
        self.assertIn('Netflix', names)
        self.assertNotIn('Swiggy', names)

    def test_monthly_surplus_and_health_score(self):
        txs = [
            {'type': 'income', 'amount': 60000, 'description': 'Salary', 'category': 'Other', 'date': '2026-09-01'},
            {'type': 'expense', 'amount': 20000, 'description': 'Rent', 'category': 'Bills', 'date': '2026-09-05'},
            {'type': 'income', 'amount': 60000, 'description': 'Salary', 'category': 'Other', 'date': '2026-10-01'},
            {'type': 'expense', 'amount': 30000, 'description': 'Rent', 'category': 'Bills', 'date': '2026-10-05'},
        ]
        res = analyze_expenses(txs, {'Bills': 40000})
        self.assertEqual(res['avg_monthly_surplus'], 35000.0)
        self.assertGreaterEqual(res['health_score']['score'], 60)


class FlaskAndSecurityTests(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.db_path = os.path.join(self.tmpdir.name, 'test_vault.sqlite3')
        self._old_env = os.environ.get('EA_VAULT_DB')
        os.environ['EA_VAULT_DB'] = self.db_path
        vault.init_db()
        self.client = app.test_client()

    def tearDown(self):
        if self._old_env is None:
            os.environ.pop('EA_VAULT_DB', None)
        else:
            os.environ['EA_VAULT_DB'] = self._old_env
        self.tmpdir.cleanup()

    def test_all_22_pages_return_200_and_security_headers(self):
        pages = [
            '/', '/transactions', '/import', '/analytics', '/forecast', '/lab',
            '/pulse', '/shield', '/news', '/notifications', '/budgets', '/goals',
            '/family', '/portfolio', '/insights', '/assistant', '/arcade', '/settings',
            '/privacy', '/terms', '/guidelines', '/security',
        ]
        for path in pages:
            resp = self.client.get(path)
            self.assertEqual(resp.status_code, 200, f'{path} failed')
            self.assertEqual(resp.headers.get('X-Content-Type-Options'), 'nosniff')
            self.assertEqual(resp.headers.get('X-Frame-Options'), 'DENY')

    def test_footer_links_and_country_guidelines(self):
        home = self.client.get('/').get_data(as_text=True)
        for href in ('/privacy', '/terms', '/guidelines', '/security', 'LICENSE.md'):
            self.assertIn(href, home)
        self.assertIn('IndexedDB v8', home)
        guide = self.client.get('/guidelines').get_data(as_text=True)
        for law in ('DPDP Act 2023', 'GDPR', 'CCPA / CPRA', 'PIPEDA', 'PDPA', 'APPI', 'LGPD'):
            self.assertIn(law, guide)
        self.assertNotIn(r'\$25', guide)
        self.assertNotIn(r'\$99', guide)

    def test_offline_assets_served(self):
        assets = [
            '/static/style.css',
            '/static/js/crypto.js',
            '/static/js/i18n.js',
            '/static/js/core.js',
            '/static/js/agent.js',
            '/static/js/locker.js',
            '/static/js/arcade.js',
            '/static/js/features.js',
            '/static/js/lab.js',
            '/static/js/v9.js',
            '/static/js/v10.js',
            '/static/js/notifications.js',
            '/static/js/ux.js',
            '/static/js/pages.js',
            '/static/libs/apexcharts/apexcharts.min.js',
            '/static/libs/flatpickr/flatpickr.min.js',
            '/static/libs/bootstrap-icons/bootstrap-icons.css',
            '/static/sw.js',
            '/static/manifest.webmanifest',
            '/static/icon.svg',
        ]
        for path in assets:
            with self.client.get(path) as resp:
                self.assertEqual(resp.status_code, 200, f'{path} failed')

    def test_zero_knowledge_account_and_sync_flow(self):
        # Unauthenticated sync must fail
        self.assertEqual(self.client.get('/api/vault/sync').status_code, 401)

        # Register account
        reg = self.client.post('/api/auth/register', json={
            'email': 'test@example.com', 'password': 'StrongPassword123', 'displayName': 'Akshat',
        })
        self.assertEqual(reg.status_code, 201)
        self.assertEqual(reg.headers.get('Cache-Control'), 'no-store')

        # Refuse plaintext upload (ZERO-KNOWLEDGE enforcement!)
        bad_push = self.client.put('/api/vault/sync', json={
            'envelope': {'encrypted': False, 'transactions': []},
        })
        self.assertEqual(bad_push.status_code, 400)

        # Accept properly shaped encrypted envelope
        envelope = {
            'encrypted': True,
            'cipher': 'AES-256-GCM',
            'salt': 'AAAA',
            'iv': 'BBBB',
            'ciphertext': 'CCCC',
        }
        good_push = self.client.put('/api/vault/sync', json={'envelope': envelope})
        self.assertEqual(good_push.status_code, 200)
        self.assertTrue(good_push.get_json()['synced'])

        # Pull back opaque ciphertext intact
        pulled = self.client.get('/api/vault/sync')
        self.assertEqual(pulled.status_code, 200)
        self.assertEqual(pulled.get_json()['envelope']['ciphertext'], 'CCCC')

        # Logout & verify blocked
        self.client.post('/api/auth/logout')
        self.assertEqual(self.client.get('/api/vault/sync').status_code, 401)

        # Wrong password rate limiting
        for _ in range(vault.MAX_FAILS):
            r = self.client.post('/api/auth/login', json={'email': 'test@example.com', 'password': 'wrong'})
            self.assertEqual(r.status_code, 401)
        locked = self.client.post('/api/auth/login', json={'email': 'test@example.com', 'password': 'wrong'})
        self.assertEqual(locked.status_code, 429)

    def test_assistant_graceful_fallback(self):
        old_key = os.environ.pop('GEMINI_API_KEY', None)
        try:
            resp = self.client.post('/api/assistant', json={'question': 'Hi'})
            self.assertEqual(resp.status_code, 200)
            self.assertFalse(resp.get_json()['configured'])
        finally:
            if old_key is not None:
                os.environ['GEMINI_API_KEY'] = old_key

    def test_fx_endpoint_honest_shape(self):
        resp = self.client.get('/api/fx?base=INR')
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertEqual(data['base'], 'INR')
        self.assertIn('live', data)
        self.assertIn('rates', data)

    def test_news_endpoint_shape(self):
        resp = self.client.get('/api/news?region=IN&topic=all')
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertEqual(data['region'], 'IN')
        self.assertIn('articles', data)
        self.assertIsInstance(data['articles'], list)

    def test_mobile_static_export_bundle(self):
        import build_mobile
        with tempfile.TemporaryDirectory() as tmp:
            out = build_mobile.build_mobile_bundle(output_dir=tmp)
            for filename in build_mobile.ROUTES.values():
                self.assertTrue((out / filename).exists(), f'Missing exported {filename}')
            home = (out / 'index.html').read_text(encoding='utf-8')
            self.assertIn('href="static/style.css"', home)
            self.assertIn('href="transactions.html"', home)
            self.assertIn('href="privacy.html"', home)
            self.assertNotIn('href="/static/', home)
            self.assertNotIn('url_for', home)
            self.assertIn('mobile-offline.js', home)
            self.assertTrue((out / 'static' / 'js' / 'mobile-offline.js').exists())
            self.assertTrue((out / 'static' / 'icon-512.png').exists())
            # Ensure API endpoints inside JS were not rewritten
            v10_js = (out / 'static' / 'js' / 'v10.js').read_text(encoding='utf-8')
            self.assertIn('/api/news', v10_js)

    def test_pdf_statement_parser_and_upload_validation(self):
        import io
        import pdf_statement
        sample = """HDFC Bank Statement of Account
Account Number: XXXX1234
Date Narration Chq/Ref Withdrawal Deposit Balance
12/12/2026 UPI-SWIGGY-BANGALORE 450.00 12,550.00
13/12/2026 NEFT CR ACME CORP SALARY 85,000.00 97,550.00
15/12/2026 POS AMAZON INDIA 1,299.50 96,250.50
Closing Balance 96,250.50
"""
        parsed = pdf_statement.parse_statement_text(sample)
        self.assertEqual(parsed['bank'], 'HDFC Bank')
        self.assertEqual(parsed['count'], 3)
        self.assertEqual(parsed['rows'][0]['type'], 'expense')
        self.assertAlmostEqual(parsed['rows'][0]['amount'], 450.00)
        self.assertEqual(parsed['rows'][1]['type'], 'income')
        self.assertAlmostEqual(parsed['rows'][1]['amount'], 85000.00)

        # Reject non-PDF upload cleanly
        bad = self.client.post('/api/import/pdf', data={'file': (io.BytesIO(b'not a pdf'), 'test.txt')}, content_type='multipart/form-data')
        self.assertEqual(bad.status_code, 400)
        bad_magic = self.client.post('/api/import/pdf', data={'file': (io.BytesIO(b'fake data'), 'stmt.pdf')}, content_type='multipart/form-data')
        self.assertIn(bad_magic.status_code, (400, 503))

    def test_offline_assets_includes_native_bridge(self):
        for asset in ('/static/js/native-bridge.js', '/static/js/tour.js'):
            with self.client.get(asset) as resp:
                self.assertEqual(resp.status_code, 200, asset)
        home = self.client.get('/').get_data(as_text=True)
        self.assertIn('All Rights Reserved', home)
        self.assertIn('data-ws="business"', home)


if __name__ == '__main__':
    unittest.main()
