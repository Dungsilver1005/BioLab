"""Additive public learning content; deliberately separate from immutable seed v1."""
import json
from pathlib import Path
from urllib.parse import urlsplit

CONTENT_PATH=Path(__file__).resolve().parents[2]/'data'/'experiment_content.json'
CONTENT_FIELDS={'topic','difficulty','duration_minutes','curriculum_alignment','principle','expected_result','explanation','source_urls'}
PRESENTATION_FIELDS=('topic','difficulty','duration_minutes')


def load_content(ids,path=CONTENT_PATH):
    try:
        payload=json.loads(Path(path).read_text(encoding='utf-8'))
        if not isinstance(payload,dict) or set(payload)!=set(ids):raise ValueError()
        for content in payload.values():
            if not isinstance(content,dict) or set(content)!=CONTENT_FIELDS:raise ValueError()
            if type(content['duration_minutes']) is not int or not 1<=content['duration_minutes']<=120:raise ValueError()
            for field in CONTENT_FIELDS-{'duration_minutes','source_urls'}:
                if not isinstance(content[field],str) or not 1<=len(content[field].strip())<=2000:raise ValueError()
            urls=content['source_urls']
            if (not isinstance(urls,list) or not 1<=len(urls)<=5
                    or any(not isinstance(url,str) or len(url)>500 or urlsplit(url).scheme!='https'
                           or not urlsplit(url).hostname or urlsplit(url).username is not None for url in urls)):
                raise ValueError()
        return payload
    except (OSError,UnicodeError,ValueError,TypeError):
        raise ValueError('Nội dung học tập canonical không hợp lệ.') from None
