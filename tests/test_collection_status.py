import datetime as dt,gzip,json,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
import portal

class CollectionStatusTests(unittest.TestCase):
 def fixture(self):
  day=json.loads((ROOT/'data/days/2026-11-25.json').read_text())
  rows=json.loads(gzip.decompress((ROOT/'archive/api'/day['raw_file']).read_bytes()))['data']
  metadata=json.loads(gzip.decompress((ROOT/'archive/api'/day['metadata_file']).read_bytes()))['data']
  return rows,metadata
 def test_all_null_and_empty_rejected_as_unavailable(self):
  rows,meta=self.fixture()
  for row in rows:row['dispatchValueInMW']=None
  for sample,code in [(rows,'source_blank'),([],'source_empty')]:
   with self.assertRaises(portal.SourceUnavailable) as caught:portal.parse('2026-11-25',sample,meta,'url',('raw','hash'),('meta','hash'))
   self.assertEqual(caught.exception.code,code)
 def test_partial_null_rejected_but_real_zero_is_valid(self):
  rows,meta=self.fixture();rows[0]['dispatchValueInMW']=None
  with self.assertRaisesRegex(ValueError,'Invalid dispatch value'):portal.parse('2026-11-25',rows,meta,'url',('raw','hash'),('meta','hash'))
  for row in rows:row['dispatchValueInMW']=0
  data=portal.parse('2026-11-25',rows,meta,'url',('raw','hash'),('meta','hash'))
  self.assertEqual(data['total'],[0]*96)
 def test_published_status_uses_only_saved_dates_without_inventing_new_days(self):
  with tempfile.TemporaryDirectory() as folder:
   root=Path(folder);(root/'archive').mkdir();(root/'data/days').mkdir(parents=True)
   (root/'data/days/2026-11-25.json').write_text('{}')
   errors=[{'date':'2026-11-28','code':'source_blank','reason':'All values null','raw':'snapshot.gz'}]
   with patch.object(portal,'ROOT',root):portal.save_report([],errors,['2026-11-28'],'2026-11-29T02:30:00Z')
   report=json.loads((root/'data/collection-status.json').read_text())
   self.assertEqual(report['latest_date'],'2026-11-25');self.assertEqual(report['accepted_dates'],[]);self.assertEqual(report['unavailable'],errors)
   self.assertEqual(report['checked_utc'],'2026-11-29T02:30:00Z');self.assertFalse((root/'data/days/2026-11-28.json').exists())
