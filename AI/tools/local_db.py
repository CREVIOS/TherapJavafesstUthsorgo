import csv
import logging
from typing import Dict, List, Optional, Tuple

from config import settings


logger = logging.getLogger(__name__)


class LocalCatalog:
    def __init__(self, med_csv: Optional[str], gen_csv: Optional[str]):
        self.med_csv = med_csv
        self.gen_csv = gen_csv
        self.meds: List[Dict] = []
        self.generics: Dict[str, Dict] = {}
        self.prefix_index: Dict[str, List[int]] = {}
        if med_csv and gen_csv:
            try:
                self._load()
            except Exception as e:
                try:
                    logger.exception("local catalog load failed: %s", e)
                except Exception:
                    pass

    def _load(self) -> None:
        # Load generics
        with open(self.gen_csv, newline='', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                name = (row.get('name') or '').strip()
                if not name:
                    continue
                self.generics[name.lower()] = {
                    'name': name,
                    'monograph_url': (row.get('monographic link') or row.get('monograph') or '').strip(),
                    'drug_class': (row.get('drug class') or '').strip(),
                    'indication': (row.get('indication') or '').strip(),
                    'details': {
                        'indication_description': (row.get('Indication description') or '').strip(),
                        'pharmacology_description': (row.get('Pharmacology description') or '').strip(),
                        'dosage_administration_description': (row.get('Dosage & Administration description') or '').strip(),
                    }
                }

        # Load medicines and join generic by name
        with open(self.med_csv, newline='', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for idx, row in enumerate(reader):
                brand = (row.get('brand name') or row.get('brand') or '').strip()
                generic = (row.get('generic') or '').strip()
                item = {
                    'brand_name': brand,
                    'generic_name': generic or None,
                    'type': (row.get('medicine type') or '').strip() or None,
                    'strength': (row.get('strength') or '').strip() or None,
                    'manufacturer': (row.get('manufacturer') or '').strip() or None,
                    'package_container': (row.get('package container') or '').strip() or None,
                    'package_size': (row.get('Package Size') or '').strip() or None,
                    'unit_price': (row.get('unit price') or '').strip() or None,
                    'generic': self.generics.get((generic or '').lower())
                }
                self.meds.append(item)
                # Build prefix index on both brand and generic
                for key in [brand, generic]:
                    k = (key or '').lower()
                    for i in range(1, min(len(k), 50) + 1):
                        pref = k[:i]
                        self.prefix_index.setdefault(pref, []).append(idx)

        # Deduplicate index lists
        for pref, lst in list(self.prefix_index.items()):
            self.prefix_index[pref] = list(dict.fromkeys(lst))

    def search_prefix(self, q: str, limit: int = 20) -> List[Dict]:
        if not q:
            return []
        key = q.lower().strip()
        idxs = self.prefix_index.get(key) or []
        out: List[Dict] = []
        for i in idxs[:limit]:
            if 0 <= i < len(self.meds):
                out.append(self.meds[i])
        return out

    def alpha(self, letter: str, limit: int = 100) -> List[Dict]:
        l = (letter or '').lower()
        if not l or len(l) != 1:
            return []
        idxs = self.prefix_index.get(l) or []
        out: List[Dict] = []
        for i in idxs[:limit]:
            if 0 <= i < len(self.meds):
                out.append(self.meds[i])
        return out

    def all_alphabetical(self, per_letter_limit: int = 100) -> Dict[str, List[Dict]]:
        buckets: Dict[str, List[Dict]] = {}
        for ch in "abcdefghijklmnopqrstuvwxyz":
            items = self.alpha(ch, per_letter_limit)
            buckets[ch] = items
        return buckets


