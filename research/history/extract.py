"""Digitize selected symbols on Seoul Museum of History 055810, sheet 12."""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from scipy import ndimage
from shapely import MultiPoint, Polygon, box, union_all
from shapely.affinity import affine_transform

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parents[1] / "public"
ID = "ttukseom-1986"
SHA = "da34655844b95d1351a19480c9e8b8624f92c08228f1415eae8641686a4a9af9"
SOURCE = {
    "title": "한강 서울지구 지형도 12 · 서울역사055810 · 이미지 4",
    "credit": "서울특별시 발행(1986), 서울역사박물관 소장 · 공공누리 제1유형",
    "catalog": "https://museum.seoul.go.kr/archive/archiveNew/NR_relicView.do?cdLanguage=KOR&mcseqno1=055810&mcseqno2=00000&mcsjgbnc=PS01003026001",
    "image": "https://museum.seoul.go.kr/_repo/image/2025/12/790554ac-f1e7-4e81-950e-0943fbb59c6d.jpg",
    "license": "https://www.kogl.or.kr/info/licenseType1.do",
    "sha256": SHA,
    "change": "건물 기호·경마장 실선·표고점 선별, 단순화 및 서울 투어 좌표 근사 변환",
    "context": "https://news.seoul.go.kr/env/archives/514955",
}

# Pixel inside each selected closed building symbol. No automatic class inference.
BUILDINGS = [
    (4976,2884),(5009,2910),  # inside the oval
    (3905,2973),(3971,2988),(3999,3047),(3967,3082),(4026,3081),
    (4087,2873),(4150,2931),(4197,2992),(4283,2957),(4340,2851),
    (4367,2924),(4454,2847),(4373,2775),(4700,2730),(4893,2651),
    (4976,2676),(5067,2702),(5090,2700),(5162,2697),(5239,2703),
    (5280,2718),(5301,2742),
    (3834,3177),(3743,3176),(3752,3232),(3941,3217),(3834,3276),(3854,3357),
    (4124,3776),(4191,3828),(4230,3740),
    (5446,3398),(5516,3319),(5572,3284),(5533,3188),
]
# Printed crosses, not samples of a continuous surface.
SPOTS = [(4286,3349,11.5),(5148,3256,14.0),(5137,2755,12.0),
         (4030,3678,13.0),(5124,2577,13.0),(4529,3902,13.1)]

# x6z0 / x6z1, zero-based building row, interior seed. Separate groups by role.
FIT = [(0,4748,2296,2661),(0,1825,4568,1217),(1,279,5711,2328),
       (1,1306,6584,6217),(1,394,6103,6658)]
CHECK = [(0,1522,2127,2520),(0,187,2161,2664),(0,5000,4578,2032),
         (0,2313,4262,2538),(0,374,4350,2582),(0,4284,4298,2491),
         (1,227,5346,2605),(1,99,5747,2208),(1,853,5793,2195),
         (1,1164,5899,2753),(1,1307,6739,6224),(1,597,6714,6559),
         (1,592,6150,6789)]


def component(labels, x, y):
    label = labels[y, x]
    if not label:
        raise ValueError(f"Seed on ink at {x},{y}")
    return labels == label


def register(image):
    tiles = [json.loads((PUBLIC / f"tiles/x6z{i}.json").read_text()) for i in (0,1)]
    samples = []
    for tile, row, u, v in FIT + CHECK:
        # 320 px window in the scan. Reject any symbol cut by the window.
        crop = image.crop((u-160,v-160,u+160,v+160))
        labels, _ = ndimage.label(np.asarray(crop) > 156)
        y, x = np.where(component(labels,160,160))
        assert min(x.min(), y.min()) > 0 and max(x.max(), y.max()) < 319
        center = [float(x.mean()+u-160), float(y.mean()+v-160)]
        ring = tiles[tile]["buildings"][row][0]
        target = Polygon(np.asarray(ring)+[12000,2000*tile]).centroid
        samples.append(dict(tile=f"x6z{tile}", row=row, pixel=center, world=[target.x,target.y]))
    design = np.array([s["pixel"]+[1] for s in samples])
    world = np.array([s["world"] for s in samples])
    n = len(FIT)
    matrix, _, rank, _ = np.linalg.lstsq(design[:n],world[:n],rcond=None)
    assert rank == 3 and np.linalg.det(matrix[:2]) > 0
    errors = np.linalg.norm(design @ matrix - world,axis=1)
    for s, e in zip(samples,errors):
        s["residualM"] = round(float(e),3)
    def stats(start,end):
        e = errors[start:end]
        return dict(count=len(e),rmseM=round(float(np.sqrt(np.mean(e**2))),3),
                    maxM=round(float(e.max()),3),samples=samples[start:end])
    report = dict(pixelToWorld=matrix.tolist(),fit=stats(0,n),check=stats(n,None),
                  scaleBar500m=round(float(np.linalg.norm([1162,-3,0] @ matrix)),2))
    return matrix, report


def outline(mask, tolerance):
    # Unite horizontal pixel runs. Keep the exterior only, ignoring type and hatching.
    y, x = np.where(np.diff(np.pad(mask,((0,0),(1,1))),axis=1))
    runs = box(x[::2]-.5,y[::2]-.5,x[1::2]-.5,y[::2]+.5)
    poly = union_all(runs)
    assert poly.geom_type == "Polygon"
    return Polygon(poly.exterior).simplify(tolerance)


def trace(image):
    # Original scan pixels with origin at upper left.
    ox, oy = 3600, 2500
    data = np.asarray(image.crop((ox,oy,5700,3950)))
    labels, _ = ndimage.label(ndimage.binary_erosion(data > 200))
    band = component(labels, 5100-ox,2760-oy)
    inner = component(labels, 4700-ox,3200-oy)
    assert 155000 < band.sum() < 166000 and 750000 < inner.sum() < 790000
    shapes = [outline(band,2),outline(inner,2)]
    labels, _ = ndimage.label(data > 156)
    windows = ndimage.find_objects(labels)
    for u,v in BUILDINGS:
        idx = labels[v-oy,u-ox]
        assert idx, (u,v)
        ys,xs = windows[idx-1]
        mask = labels[ys,xs] == idx
        assert 60 < mask.sum() < 30000, (u,v,mask.sum())
        poly = outline(mask,1.8)
        shapes.append(affine_transform(poly,[1,0,0,1,xs.start,ys.start]))
    return [affine_transform(p,[1,0,0,1,ox,oy]) for p in shapes]

def sensitivity(report):
    samples = report["fit"]["samples"]
    design = np.array([s["pixel"]+[1] for s in samples])
    world = np.array([s["world"] for s in samples])
    points = np.array([list(p)+[1] for r in report["pixelRings"] for p in r])
    for i,s in enumerate(samples):
        keep = np.arange(len(samples)) != i
        refit, _, rank, _ = np.linalg.lstsq(design[keep],world[keep],rcond=None)
        assert rank == 3
        shifts = np.linalg.norm(points @ (refit-report["pixelToWorld"]),axis=1)
        s["maxVertexShiftWithoutM"] = round(float(shifts.max()),3)


def main(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise ValueError("Expected the museum's image 4 of 055810")
    Image.MAX_IMAGE_PIXELS = 11974*8974
    image = Image.open(path).convert("L")
    assert image.size == (11974,8974)
    matrix, report = register(image)
    shapes = trace(image)
    def project(x,y):
        return np.round([x,y,1] @ matrix,2).tolist()
    rings = [[project(u,v) for u,v in list(s.exterior.coords)[:-1]] for s in shapes]
    outer, inner, *buildings = map(Polygon,rings)
    assert all(p.is_valid and p.area > 0 for p in (outer,inner,*buildings))
    hull = MultiPoint([s["world"] for s in report["fit"]["samples"]]).convex_hull
    assert all(hull.covers(p) for p in [outer,*buildings])
    assert outer.contains(inner)
    for i,p in enumerate(buildings):
        assert inner.contains(p) if i < 2 else outer.disjoint(p), i
        assert all(p.disjoint(q) for q in buildings[:i]), i
    spots = [[*project(x,y),z] for x,y,z in SPOTS]
    bounds = union_all([outer,*buildings]).bounds
    points = np.array(spots)[:,:2]
    extent = [min(bounds[0],points[:,0].min()),min(bounds[1],points[:,1].min()),
              max(bounds[2],points[:,0].max()),max(bounds[3],points[:,1].max())]
    data = dict(id=ID,schema=1,source=SOURCE,period=dict(aerial="1986-08",field="1986-10"),
        coordinates="seoul-tour world [x east,z south] m",bounds=extent,
        fact="도면에 표시된 경마장, 건물 기호와 표고 숫자",
        estimate="윤곽 및 모든 월드 위치. 경마장 이중 실선을 주로로 해석",
        unknown="건물 높이·층수·용도·입면, 지표면, 미수록 구역, 독립 측량 오차",
        comparison="현대 건물 기호 중심 간 차이 · 독립 측량 정확도 미상",
        check={k:v for k,v in report["check"].items() if k!="samples"},
        track=dict(outer=rings[0],inner=rings[1]),
        buildingSymbols=rings[2:],verticalDatum="인천만 평균해면",spotHeights=spots)
    report["sourceSha256"] = SHA
    report["pixelRings"] = [list(p.exterior.coords)[:-1] for p in shapes]
    report["spotPixels"] = SPOTS
    sensitivity(report)
    for dest, content in [(HERE/(ID+"-registration.json"),report),
                          (PUBLIC/"history"/(ID+".json"),data)]:
        dest.write_text(json.dumps(content,ensure_ascii=False,allow_nan=False,separators=(",",":"))+"\n")
    print(ID, data["check"], extent, "scale bar", report["scaleBar500m"], "m")
    print(len(buildings),"symbols, track envelopes (m²)",round(outer.area),round(inner.area))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
