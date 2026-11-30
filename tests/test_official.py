import datetime as dt
import sys
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import official


class OfficialDailyTests(unittest.TestCase):
    day = dt.date(2026, 11, 26)
    meta = [
        {'id': 1, 'name': 'Hydro A', 'powerPlantComplex': {'energyType': {'name': 'Major Hydro'}}},
        {'id': 2, 'name': 'BESS', 'powerPlantComplex': {'energyType': {'name': 'Oil (IPP)'}}},
        {'id': 3, 'name': 'Solar A', 'powerPlantComplex': {'energyType': {'name': 'Ground Solar'}}},
    ]

    def record(self, plant, mwh):
        return {'powerPlantId': plant, 'reportDate': '2026-11-25T18:30:00.000Z', official.DAILY_VALUE: mwh}

    def test_query_covers_the_complete_sri_lanka_reporting_day(self):
        query = parse_qs(urlsplit(official.daily_request(self.day, self.day)).query)
        self.assertEqual(query['from'], ['2026-11-25T18:30:00.000Z'])
        self.assertEqual(query['to'], ['2026-11-26T18:29:59.999Z'])

    def test_signed_storage_and_missing_values_stay_distinct(self):
        parsed = official.parse_daily([self.record(1, 42), self.record(2, -5), self.record(3, None)],
                                      self.meta, self.day, self.day)
        rows = parsed[self.day.isoformat()]
        summary = official.summarize(rows)
        self.assertEqual(summary['net_mwh'], 37)
        self.assertEqual(summary['generation_mwh'], 42)
        self.assertEqual(summary['available'], 2)
        self.assertEqual(summary['listed'], 3)
        self.assertEqual(summary['groups']['Storage (net)']['mwh'], -5)
        self.assertIsNone(summary['groups']['Solar']['mwh'])

    def test_null_only_report_is_unavailable_and_zero_is_a_reading(self):
        self.assertEqual(official.parse_daily([self.record(1, None)], self.meta, self.day, self.day), {})
        found = official.parse_daily([self.record(1, 0)], self.meta, self.day, self.day)
        self.assertEqual(official.summarize(found[self.day.isoformat()])['net_mwh'], 0)

    def test_duplicate_and_wrong_date_are_rejected(self):
        row = self.record(1, 20)
        with self.assertRaisesRegex(ValueError, 'Duplicate'):
            official.parse_daily([row, row], self.meta, self.day, self.day)
        with self.assertRaisesRegex(ValueError, 'outside'):
            official.parse_daily([row], self.meta, self.day + dt.timedelta(days=1),
                                 self.day + dt.timedelta(days=1))
