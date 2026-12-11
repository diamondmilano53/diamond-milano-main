"""Verify saved A+ evidence and prepare an unpublished import manifest.

Does not change the storefront, database, source Drive, or accepted image bytes.
Existing variant targets require exact original-byte hashes or Drive IDs.
"""
from collections import Counter
from pathlib import Path
import csv
import hashlib
import json

from PIL import Image
from a_plus_catalog import ROOT, OUT, dump, now


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def relative(path):
    resolved = path.resolve()
    assert resolved.is_relative_to(ROOT.resolve()), "Asset outside project"
    return resolved.relative_to(ROOT).as_posix()


def main():
    progress = json.loads((OUT / 'progress.json').read_text(encoding='utf-8'))
    catalogue = json.loads((ROOT / 'web/src/data/products.json').read_text(encoding='utf-8'))
    assert len(progress['runs']) == 30
    assert all(r.get('processing_complete') for r in progress['runs'])
    targets = []
    for product in catalogue['products']:
        for variant in product['variants']:
            photos = [catalogue['images'][k] for k in variant['images']]
            targets.append({
                'product_id': product['id'], 'product_sku': product['sku'],
                'variant_sku': variant['sku'],
                'source_ids': {p.get('sourceId') for p in photos},
                'source_hashes': {p.get('sha256') for p in photos},
            })

    accepted, records, summaries, checked_sources = [], [], [], set()
    for run in progress['runs']:
        root = Path(run['output'])
        for filename in ['inventory.json', 'listing-copy.json', 'listing.html',
                         'review-sheet.html', 'asset-sources.csv']:
            assert (root / filename).is_file(), f"Missing run artifact: {root / filename}"
        sources = {s['id']: s for v in run['variants'] for s in v['sources']}
        for source in sources.values():
            path = Path(source['path'])
            assert path.is_file() and digest(path) == source['sha256'], f"Source changed: {path}"
            checked_sources.add(relative(path))

        def checked_asset(asset, key, variant=None):
            assert asset['review_status'] == 'QA_ACCEPTED_UNPUBLISHED'
            path = root / asset['file']
            assert path.is_file() and digest(path) == asset['sha256'], f"Accepted asset changed: {path}"
            assert set(asset['source_ids']).issubset(sources)
            if variant:
                assert set(asset['source_ids']).issubset({s['id'] for s in variant['sources']})
            prompt = json.loads((root / asset['prompt_file']).read_text(encoding='utf-8'))
            prompt_ids = prompt.get('source_ids') or [prompt.get('source_file_id')]
            assert None not in prompt_ids and set(prompt_ids) == set(asset['source_ids']), f"Prompt source mismatch: {path}"
            review_key = variant['id'] if variant else key
            review = root / 'reviews' / (review_key + '-source-versus-result.png')
            assert review.is_file(), f"Missing review image: {review}"
            with Image.open(path) as image:
                assert image.format == 'PNG'
                width, height = image.size
                image.verify()
            item = {
                'key': f"aplus-r{run['run']:02d}-{variant['id'] if variant else key}",
                'role': key, 'run': run['run'], 'model': run['model'],
                'variant_id': variant['id'] if variant else None,
                'file': relative(path), 'sha256': asset['sha256'],
                'width': width, 'height': height, 'alt': asset.get('alt', key),
                'source_ids': asset['source_ids'],
                'source_filenames': asset['source_filenames'],
                'source_hashes': [sources[k]['sha256'] for k in asset['source_ids']],
                'review_file': relative(review), 'prompt_file': relative(root / asset['prompt_file']),
                'status': 'QA_ACCEPTED_UNPUBLISHED',
            }
            accepted.append(item)
            return item

        secondaries = [checked_asset(a, key) for key, a in run.get('assets', {}).items()]
        for variant in run['variants']:
            assert variant['status'] in ['DONE', 'REVIEW', 'BLOCKED']
            hero = None
            if variant['status'] == 'DONE':
                hero = checked_asset(variant['assets']['hero'], 'hero', variant)
            else:
                assert not variant.get('assets', {}).get('hero'), 'Unreviewed hero retained'
                assert variant.get('missing'), 'Unclear variant needs a specific reason'
            ids = {s['id'] for s in variant['sources']}
            hashes = {s['sha256'] for s in variant['sources']}
            matches = [
                {k: t[k] for k in ['product_id', 'product_sku', 'variant_sku']}
                for t in targets if t['product_sku'] == run['model'] and
                (ids.intersection(t['source_ids']) or hashes.intersection(t['source_hashes']))
            ]
            records.append({
                'run': run['run'], 'model': run['model'], 'run_label': run['label'],
                'variant_id': variant['id'], 'colour_label': variant.get('observed', {}).get('colour_label', variant['folder_name']),
                'status': variant['status'], 'hero': hero,
                'a_plus_images': [a for a in secondaries if set(a['source_ids']).issubset(ids)],
                'source_files': [{k: s[k] for k in ['id', 'name', 'sha256', 'path']} for s in variant['sources']],
                'existing_targets': matches, 'missing': variant.get('missing', []),
                'listing_copy': run['listing_copy'], 'published': False,
                'price_action': 'preserve_current', 'stock_action': 'preserve_current',
            })
        summaries.append({
            'run': run['run'], 'model': run['model'], 'label': run['label'],
            'status': run['status'], 'processing_complete': True,
            'heroes': sum(v['status'] == 'DONE' for v in run['variants']),
            'variants': len(run['variants']), 'secondary_images': len(secondaries),
            'output': relative(root), 'missing': run.get('missing', []),
        })

    target_counts = Counter(
        (t['product_id'], t['variant_sku']) for r in records if r['hero'] for t in r['existing_targets']
    )
    updates, mapping_review = [], []
    for record in records:
        if not record['hero']:
            continue
        matches = record['existing_targets']
        if len(matches) != 1 or target_counts[(matches[0]['product_id'], matches[0]['variant_sku'])] != 1:
            mapping_review.append({
                'run': record['run'], 'variant_id': record['variant_id'],
                'colour_label': record['colour_label'], 'targets': matches,
                'reason': 'No unique one-to-one match to an existing SKU; do not infer from folder label.',
            })
            continue
        updates.append({
            **matches[0], 'run': record['run'], 'variant_id': record['variant_id'],
            'hero_key': record['hero']['key'],
            'a_plus_image_keys': [a['key'] for a in record['a_plus_images']],
            'published': False, 'price_action': 'preserve_current', 'stock_action': 'preserve_current',
        })

    stats = {
        'runs_processed': len(summaries), 'models': len({r['model'] for r in summaries}),
        'run_statuses': dict(Counter(r['status'] for r in summaries)),
        'variant_statuses': dict(Counter(r['status'] for r in records)),
        'accepted_images': len(accepted), 'accepted_heroes': sum(a['role'] == 'hero' for a in accepted),
        'accepted_secondary_images': sum(a['role'] != 'hero' for a in accepted),
        'source_files_hash_checked': len(checked_sources),
        'matched_variant_updates': len(updates), 'accepted_heroes_needing_sku_mapping': len(mapping_review),
    }
    manifest = {
        'created_at': now(), 'mode': 'UNPUBLISHED_IMPORT_PREPARATION',
        'source_drive_unchanged': True, 'storefront_updated': False,
        'instructions': [
            'Register media keys with their verified files before applying matched SKU image updates.',
            'Do not publish or infer prices, stock, specs, gender or SKU mappings from this export.',
            'REVIEW variants are not final images and are excluded from matched image updates.',
            'Attach each A+ image only to the variant whose exact source supports it.',
        ],
        'stats': stats, 'runs': summaries, 'assets': accepted, 'variants': records,
        'matched_variant_updates': updates, 'sku_mapping_review': mapping_review,
        'skipped_folders': progress['skipped'],
    }
    dump(OUT / 'import-manifest.json', manifest)
    dump(OUT / 'integrity-report.json', {'status': 'PASS', 'checked_at': now(), **stats})
    with (OUT / 'run-summary.csv').open('w', encoding='utf-8-sig', newline='') as handle:
        writer = csv.DictWriter(handle, fieldnames=list(summaries[0]))
        writer.writeheader()
        for row in summaries:
            writer.writerow({**row, 'missing': '; '.join(row['missing'])})
    print(json.dumps({'status': 'PASS', **stats}))


if __name__ == '__main__':
    main()
