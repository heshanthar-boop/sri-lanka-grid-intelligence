"""Collect published daily energy separately from the PUCSL 15-minute archive."""
import datetime as dt
import json
import math
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import portal

ROOT = Path(__file__).resolve().parents[1]
EDL_URL = 'https://edlcare.edl.lk/gensum/details'
DAILY_ENDPOINT = portal.BASE + '/api/daily-generation-statistics'
DAILY_VALUE = 'dailyTotalEnergyInMwh'


def daily_request(first, last):
    def utc_text(day):
        return day.astimezone(dt.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')

    start = dt.datetime.combine(first, dt.time.min, portal.TZ)
    end = dt.datetime.combine(last + dt.timedelta(days=1), dt.time.min, portal.TZ)
    query = urllib.parse.urlencode({
        'dateAggregation': 'day',
        'from': utc_text(start),
        'to': utc_text(end - dt.timedelta(milliseconds=1)),
    })
    return DAILY_ENDPOINT + '?' + query


def date_from_report(label):
    stamp = dt.datetime.fromisoformat(label.replace('Z', '+00:00'))
    if stamp.tzinfo is None:
        raise ValueError('Daily report timestamp lacks timezone')
    local = stamp.astimezone(portal.TZ)
    if local.time() != dt.time.min:
        raise ValueError('Daily report timestamp is not midnight in Sri Lanka')
    return local.date()


def parse_daily(records, metadata, first, last):
    plants = {}
    for plant in metadata:
        plant_id = plant['id']
        name = plant['name']
        category = (plant.get('powerPlantComplex') or {}).get('energyType') or {}
        source = category.get('name', '')
        group = portal.group(source)
        if 'bess' in name.lower() or 'battery' in name.lower():
            group = 'Storage (net)'
        entry = (name, source, group)
        if plant_id in plants and plants[plant_id] != entry:
            raise ValueError(f'Conflicting metadata for plant {plant_id}')
        plants[plant_id] = entry

    reports, seen = {}, set()
    for record in records:
        date = date_from_report(record['reportDate'])
        if not first <= date <= last:
            raise ValueError('Daily report outside requested dates')
        plant_id = record['powerPlantId']
        value = record[DAILY_VALUE]
        if value is not None and (isinstance(value, bool) or not isinstance(value, (int, float))
                                  or not math.isfinite(value)):
            raise ValueError('Invalid daily energy value')
        key = (date, plant_id)
        if key in seen:
            raise ValueError(f'Duplicate daily row on {date} for plant {plant_id}')
        seen.add(key)
        name, source, group = plants.get(plant_id, (f'Plant {plant_id}', '', None))
        reports.setdefault(date.isoformat(), []).append({
            'plant_id': plant_id, 'plant': name, 'publisher_category': source,
            'source': group or 'Unclassified', 'mwh': value,
        })
    return {date: sorted(rows, key=lambda row: row['plant_id']) for date, rows in reports.items()
            if any(row['mwh'] is not None and row['source'] != 'Storage (net)' for row in rows)}


def summarize(rows):
    groups = {}
    for row in rows:
        entry = groups.setdefault(row['source'], {'mwh': None, 'available': 0, 'listed': 0})
        entry['listed'] += 1
        if row['mwh'] is not None:
            entry['mwh'] = (entry['mwh'] or 0) + row['mwh']
            entry['available'] += 1
    return {
        'net_mwh': round(sum(group['mwh'] or 0 for group in groups.values()), 6),
        'generation_mwh': round(sum(group['mwh'] or 0 for name, group in groups.items()
                                    if name != 'Storage (net)'), 6),
        'available': sum(group['available'] for group in groups.values()),
        'listed': len(rows),
        'groups': groups,
    }


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False,
                                    separators=(',', ':')) + '\n', encoding='utf-8')
    temporary.replace(path)


def save_daily_batch(days, metadata, meta_ref, first, last):
    source = daily_request(first, last)
    raw, records = portal.get(source, timeout=35)
    reports = parse_daily(records, metadata, first, last)
    if not reports:
        return False
    raw_name, raw_hash = portal.store(raw, 'daily-generation')
    for date, rows in reports.items():
        path = days / f'{date}.json'
        report = {'date': date, 'source_url': source, 'raw_file': raw_name, 'sha256': raw_hash,
                  'metadata_file': meta_ref[0], 'metadata_sha256': meta_ref[1],
                  'rows': rows, 'summary': summarize(rows)}
        if path.is_file():
            old = json.loads(path.read_text(encoding='utf-8'))
            # Keep a published snapshot through null or omitted-row regressions.
            old_ids = {row['plant_id'] for row in old['rows'] if row['mwh'] is not None}
            reported_ids = {row['plant_id'] for row in rows if row['mwh'] is not None}
            if old['rows'] == rows or not old_ids.issubset(reported_ids):
                continue
        write_json(path, report)
    return True


def collect_daily(folder, today):
    days = folder / 'pucsl'
    seed = not any(days.glob('????-??-??.json'))
    last = today - dt.timedelta(days=1)
    first = last - dt.timedelta(days=13)
    metadata_raw, metadata = portal.get(portal.BASE + '/api/metadata/power-plants', timeout=35)
    meta_ref = portal.store(metadata_raw, 'metadata')
    fresh = save_daily_batch(days, metadata, meta_ref, first, last)
    if seed:
        floor = last - dt.timedelta(days=182)
        oldest = first - dt.timedelta(days=1)
        while oldest >= floor:
            beginning = max(floor, oldest - dt.timedelta(days=30))
            try:
                save_daily_batch(days, metadata, meta_ref, beginning, oldest)
            except (OSError, ValueError, TypeError, KeyError) as error:
                print(f'Daily history {beginning} to {oldest}: {error}', flush=True)
                if isinstance(error, (OSError, TimeoutError)):
                    break
            oldest = beginning - dt.timedelta(days=1)
    return 'ok' if fresh else 'empty'


def check_edl():
    request = urllib.request.Request(EDL_URL, headers={'User-Agent': 'SLGI public-data updater/1.0'})
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            if response.headers.get('cf-mitigated', '').lower() == 'challenge':
                return 'verification_required'
            return 'direct_only'
    except urllib.error.HTTPError as error:
        return 'verification_required' if error.headers.get('cf-mitigated', '').lower() == 'challenge' else 'direct_only'
    except (urllib.error.URLError, TimeoutError):
        return 'direct_only'


def main():
    folder = ROOT / 'data/official'
    checked = dt.datetime.now(dt.timezone.utc)
    try:
        status = collect_daily(folder, checked.astimezone(portal.TZ).date())
    except (OSError, ValueError, TypeError, KeyError) as error:
        print('PUCSL daily energy refresh failed:', error, flush=True)
        status = 'error'
    days = {}
    for path in sorted((folder / 'pucsl').glob('????-??-??.json')):
        summary = json.loads(path.read_text(encoding='utf-8'))['summary']
        days[path.stem] = {key: summary[key] for key in ('net_mwh', 'generation_mwh', 'available', 'listed')}
    index = json.loads((ROOT / 'data/index.json').read_text(encoding='utf-8'))
    latest = next(reversed(days), None)
    edl_status = check_edl()
    write_json(folder / 'index.json', {
        'schema_version': 1,
        'checked_at': checked.isoformat(),
        'edl': {'status': edl_status},
        'pucsl': {'status': status, 'latest': latest, 'days': days,
                  'dispatch_latest': max(index['dates'], default=None)},
    })
    print(f'Official data: PUCSL daily={status}, latest={latest}, EDL={edl_status}', flush=True)


if __name__ == '__main__':
    main()
