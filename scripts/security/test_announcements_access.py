"""Read-only live access regression checks.

Run: python3 scripts/security/test_announcements_access.py
For staff coverage, set STAFF_SESSION_FILE to a freshly minted auth session and
EXPECTED_ANNOUNCEMENT_COUNT to the independently verified total row count.
No accounts or announcement rows are created or modified.
"""
import json
import os
from pathlib import Path
import unittest
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[2]
CONFIG = {}
for line in (ROOT / '.env').read_text().splitlines():
    if line.strip() and not line.lstrip().startswith('#') and '=' in line:
        key, value = line.split('=', 1)
        CONFIG[key.strip()] = value.strip().strip('"').strip("'")


def fetch_rows(query, token=None):
    key = os.environ.get('VITE_SUPABASE_PUBLISHABLE_KEY') or CONFIG['VITE_SUPABASE_PUBLISHABLE_KEY']
    base = os.environ.get('VITE_SUPABASE_URL') or CONFIG['VITE_SUPABASE_URL']
    request = Request(
        f'{base}/rest/v1/announcements?select=id,is_active&{query}',
        headers={'apikey': key, 'Authorization': f'Bearer {token or key}'},
    )
    with urlopen(request, timeout=30) as response:
        return json.load(response)


class AnnouncementAccessTests(unittest.TestCase):
    def test_public_cannot_read_inactive_announcements(self):
        self.assertEqual(fetch_rows('is_active=eq.false'), [])

    def test_public_unfiltered_read_only_returns_active_announcements(self):
        rows = fetch_rows('')
        self.assertTrue(all(row['is_active'] is True for row in rows))
        expected = os.environ.get('EXPECTED_ACTIVE_ANNOUNCEMENT_COUNT')
        if expected is not None:
            self.assertEqual(len(rows), int(expected))

    @unittest.skipUnless(
        os.environ.get('STAFF_SESSION_FILE') and os.environ.get('EXPECTED_ANNOUNCEMENT_COUNT'),
        'Staff check requires a session and independently verified row count',
    )
    def test_staff_can_still_read_all_announcements(self):
        session = json.loads(Path(os.environ['STAFF_SESSION_FILE']).read_text())
        rows = fetch_rows('', session['access_token'])
        self.assertEqual(len(rows), int(os.environ['EXPECTED_ANNOUNCEMENT_COUNT']))


if __name__ == '__main__':
    unittest.main(verbosity=2)