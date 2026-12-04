import pytest

from backend.app import create_app


PATHS = [
    'js/views/lab-practice-catalog.js', 'js/views/practice-controller.js', 'js/views/onion-presentation.js',
    'js/simulation3d/views/onion-practice-view.js',
    'js/simulation3d/views/practice-view.js', 'js/simulation3d/assets/practice-models.js',
    *[f'js/simulation3d/experiments/{name}.js' for name in (
        'practice-definition', 'practice-session', 'protist-practice', 'cell-comparison-practice',
        'photosynthesis-practice', 'germination-practice', 'water-transport-practice',
        'digestion-practice', 'ventilation-practice', 'dna-practice', 'mitosis-practice')],
    *[f'js/simulation3d/core/{name}.js' for name in (
        'interaction-engine', 'object-picker', 'selection-controller', 'selection-feedback',
        'drag-controller', 'drag-motion', 'snap-controller', 'snap-resolver', 'effect-controller', 'experiment-bridge')],
    *[f'js/simulation3d/experiments/{name}.js' for name in (
        'onion-action-adapter', 'onion-snap-config', 'onion-effects', 'onion-practice-session')],
]


@pytest.mark.parametrize('path', PATHS)
def test_practice_modules_are_exact_local_static_routes(path):
    client = create_app({'TESTING': True, 'LOCAL_PUBLIC': True}).test_client()
    response = client.get('/' + path)
    assert response.status_code == 200
    assert 'javascript' in response.content_type


@pytest.mark.parametrize('path', PATHS)
def test_practice_modules_do_not_enable_flask_static_on_hosted_runtime(path):
    client = create_app({'TESTING': True, 'LOCAL_PUBLIC': False}).test_client()
    assert client.get('/' + path).status_code == 404
