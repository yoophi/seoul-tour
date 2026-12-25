"""Extract two single-row sites from the checked-in Seoul survey."""
import json
from pathlib import Path

from shapely import Polygon
from shapely.affinity import rotate, translate

from building_footprint import footprint, load, tiles


def site(key, tile, index, original_floors, floors, height):
    points, levels, _, registered, use, *_ = load(tile)['buildings'][index]
    assert (levels, registered, use) == (original_floors, None, '업무시설')
    record = dict(key=key, rows=f'{tile}:{index}', floors=floors, height=height)
    m = footprint(record)
    # Keep the library clock centred on the projecting entrance, parallel
    # to the plaza. The tower's longest axis already faces Sogong-ro.
    if key == 'seoul-library':
        m.update(x=6573.58, z=-1240, angle=0)
    tx, tz = tiles[tile]
    p = rotate(translate(Polygon(points), tx-m['x'], tz-m['z']), -m['angle'], origin=(0, 0))
    # Preserve the shallow entrance steps and the full curved street front.
    m['outline'] = [[round(x, 2), round(z, 2)] for x, z in list(p.exterior.coords)[:-1]]
    assert Polygon(m['outline']).symmetric_difference(p).area < .001*p.area
    del m['w'], m['d']
    return dict(id=key, **m)


sites = [site('seoul-library', 'x3z-1', 3241, 7, 4, 26),
         site('post-tower', 'x3z0', 9342, 21, 21, 89.82)]
Path('src/signature-buildings.json').write_text(json.dumps(sites, ensure_ascii=False, indent=1)+'\n')
