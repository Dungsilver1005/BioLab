from collections import Counter
from copy import deepcopy
import json
from pathlib import Path

import pytest

from backend.routes.catalog import CANONICAL,load_catalog
from backend.services.experiment_content import load_content
from backend.simulation.engine import REGISTRY


def test_ten_labs_distribution_metadata_registry_and_immutable_seed_shape():
    catalog=load_catalog()
    assert len(catalog)==10
    assert Counter(row['grade'] for row in catalog.values())=={6:3,7:3,8:2,9:2}
    assert set(REGISTRY)=={(slug,1) for slug in catalog}
    content=load_content(catalog)
    for slug,row in catalog.items():
        assert 'principle' not in row  # Additive metadata never changes immutable v1 DB records.
        assert content[slug]['source_urls']
        assert 'minh họa' in row['description']
    assert 'mendel-monohybrid' not in catalog


def test_three_original_v1_catalog_records_are_unchanged():
    original=json.loads((Path(__file__).resolve().parents[1]/'fixtures/legacy-catalog-v1.json').read_text(encoding='utf-8'))
    current=load_catalog()
    assert len(original['experiments'])==3
    for row in original['experiments']:
        assert current[row['id']]==row


@pytest.mark.parametrize('mutate',[
    lambda c:c.pop('dna-complement'),
    lambda c:c['dna-complement'].update(duration_minutes=True),
    lambda c:c['dna-complement'].update(source_urls=['javascript:alert(1)']),
    lambda c:c['dna-complement'].update(answers=['secret']),
    lambda c:c['dna-complement'].update(principle=''),
])
def test_invalid_learning_content_fails_closed(tmp_path,mutate):
    content=deepcopy(load_content(CANONICAL));mutate(content)
    path=tmp_path/'invalid.json';path.write_text(json.dumps(content),encoding='utf-8')
    with pytest.raises(ValueError):load_content(CANONICAL,path)
