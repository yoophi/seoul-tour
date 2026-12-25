"""Seoul Special City sheet 6. Grid fit and period comparison are separate."""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from pyproj import Transformer
from shapely import Polygon

ROOT = Path(__file__).resolve().parents[2]
SOURCE = {
    "title": "서울특별시(SEOUL SPECIAL CITY)지도 제6장",
    "credit": "1901공병기지측지부대 발행(1957), 서울역사박물관 소장 · 공공누리 제1유형",
    "catalog": "https://museum.seoul.go.kr/archive/archiveNew/NR_archiveView.do?ctgryId=CTGRY785&fileId=H-TRNS-67516-785&fileSn=300&type=C&upperNodeId=CTGRY785",
    "image": "https://museum.seoul.go.kr:8088/ARCHIVE_DATA/master/1010/A000000247/a84c2b5d-701e-482e-9c16-85021de32881.jpg",
    "license": "https://www.kogl.or.kr/info/licenseType1.do",
    "sha256": "a667d0527f862aa06a5f75e51764b64aa6e8136c7cc1e24301b258f3023014c6",
    "change": "뚝섬 일대 타원형 이중선의 외곽만 수동 전사 후 좌표 변환",
}

# Upper-left origin, pixels in a 7x inspection of [528,690) x [932,1040).
OUTLINE = [(143,285),(146,251),(156,215),(178,180),(207,154),(239,135),
           (276,120),(320,112),(367,108),(401,117),(570,172),(742,235),
           (896,290),(933,309),(966,342),(986,377),(1001,428),(1005,480),
           (1001,524),(987,563),(963,605),(931,644),(896,671),(859,686),
           (816,690),(782,681),(621,624),(440,562),(257,499),(219,477),
           (183,445),(160,401),(147,356),(142,318)]

# Inverse of the map's Bessel UTM grid, then EPSG Tokyo to WGS 84 (5).
TO_WORLD = Transformer.from_pipeline(
    "+proj=pipeline +step +inv +proj=utm +zone=52 +ellps=bessel "
    "+step +proj=push +v_3 +step +proj=cart +ellps=bessel "
    "+step +proj=helmert +x=-147 +y=506 +z=687 "
    "+step +inv +proj=cart +ellps=WGS84 +step +proj=pop +v_3 "
    "+step +proj=unitconvert +xy_in=rad +xy_out=deg")


def line_offset(strip):
    # Estimate line center in a 13 px search window across 71 scanlines.
    profile = np.median(strip,axis=0)
    offsets = np.arange(13)
    weight = np.maximum(0,np.median(profile)-profile)
    weight[abs(offsets-np.argmin(profile))>1] = 0
    return float(np.average(offsets-6,weights=weight))


def coordinates(image):
    samples = []
    for i in range(3):
        for j in range(4):
            x,y = round(584+i*191+j*3.5),669-i*3+j*189
            u = x + line_offset(image[y-35:y+36,x-6:x+7])
            v = y + line_offset(image[y-6:y+7,x-35:x+36].T)
            samples.append(dict(fit=i in (0,2) and j in (0,3), pixel=[u,v],
                                grid=[327000+i*1000,4158000-j*1000]))
    fit = np.array([s["fit"] for s in samples])
    pixel = np.array([s["pixel"]+[1] for s in samples])
    grid = np.array([s["grid"] for s in samples])
    matrix,_,rank,_ = np.linalg.lstsq(pixel[fit],grid[fit],rcond=None)
    assert rank == 3
    errors = np.linalg.norm(pixel @ matrix-grid,axis=1)
    for sample,error in zip(samples,errors):
        sample["residualM"] = round(float(error),3)
    checks = errors[~fit]
    report = dict(pixelToGrid=matrix.tolist(),samples=samples,
                  gridCheck=dict(count=len(checks),rmseM=round(float(np.mean(checks**2)**.5),3),
                                 maxM=round(float(checks.max()),3)))
    return matrix, report


def main(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SOURCE["sha256"]:
        raise ValueError("Unexpected scan of sheet 6")
    image = np.asarray(Image.open(path).convert('L'))
    assert image.shape == (2744,2055)
    matrix, report = coordinates(image)
    pixel = (np.array(OUTLINE)+.5)/7-.5+[528,932]
    east,north = (np.c_[pixel,np.ones(len(pixel))] @ matrix).T
    lon,lat = TO_WORLD.transform(east,north)
    ring = np.round(np.c_[(lon-126.9035)*88360,(37.5552-lat)*111000],2).tolist()
    polygon = Polygon(ring)
    assert polygon.is_valid and polygon.area > 0
    data = dict(id="ttukseom-1957",schema=1,source=SOURCE,
                period=dict(base=1951,aerialRevision=1956,edition="1957-04"),
                fact="도면의 타원형 이중선",estimate="뚝섬 경마장으로 해석한 외곽과 월드 위치",
                unknown="개별 기호 측량일, 지상 정확도, 건물·높이·주로 폭",
                coordinates="seoul-tour world [x east,z south] m",bounds=list(polygon.bounds),
                gridCheck=report["gridCheck"],outline=ring)
    report.update(sourceSha256=SOURCE["sha256"],pixelRing=pixel.tolist())
    for dest,content in [(ROOT/"public/history/ttukseom-1957.json",data),
                         (ROOT/"research/history/ttukseom-1957-registration.json",report)]:
        dest.write_text(json.dumps(content,ensure_ascii=False,allow_nan=False,separators=(",",":"))+"\n")
    print(data["gridCheck"],polygon.bounds,polygon.centroid)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
