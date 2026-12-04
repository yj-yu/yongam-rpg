"""Derive attributed WGS84 GeoJSON from checked-in OSM XML, without invented geometry.

Run from any directory with Python's standard library only. Sources are never
modified. No network access, coordinate snapping, synthetic closures or inferred
heights occur here. Full relation supplements preserve holes beyond the extract.
"""
from pathlib import Path
from collections import Counter, defaultdict
import datetime
import gzip
import hashlib
import json
import math
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent / "data"
REQUESTED_BBOX = [127.490, 36.600, 127.525, 36.632]
SOURCE_URL = "https://api.openstreetmap.org/api/0.6/map?bbox=127.490,36.600,127.525,36.632"
LICENSE_URL = "https://opendatacommons.org/licenses/odbl/1-0/"
ATTRIBUTION = "© OpenStreetMap contributors"
sources = ["raw-osm.osm.gz", "raw-relation-9081692.osm.gz", "raw-relation-9081709.osm.gz"]
records = {}
record_sources = {}
base_keys = set()
version_conflicts = []
source_records = []

for filename in sources:
    path = ROOT / filename
    archive = path.read_bytes()
    raw = gzip.decompress(archive)
    document = ET.fromstring(raw)
    assert document.tag == "osm", filename
    meta_name = "osm-map-acquisition-attempt.json" if filename == "raw-osm.osm.gz" else filename.replace("raw-relation-", "relation-").replace(".osm.gz", "-acquisition.json")
    acquisition = json.loads((ROOT / meta_name).read_text())
    assert acquisition["httpStatus"] == "200", filename
    assert hashlib.sha256(raw).hexdigest() == acquisition["uncompressedSha256"], "Raw source checksum mismatch: " + filename
    assert hashlib.sha256(archive).hexdigest() == acquisition["archiveSha256"], "Archive checksum mismatch: " + filename
    source_records.append({"file": filename, "url": acquisition["endpoint"], "acquiredAt": acquisition["endedAt"], "compression": "gzip", "bytes": len(archive), "sha256": hashlib.sha256(archive).hexdigest(), "uncompressedBytes": len(raw), "uncompressedSha256": hashlib.sha256(raw).hexdigest(), "generator": document.get("generator"), "license": LICENSE_URL, "attribution": ATTRIBUTION})
    for element in document:
        if element.tag not in {"node", "way", "relation"}:
            continue
        key = element.tag + "/" + element.get("id")
        if filename == "raw-osm.osm.gz":
            base_keys.add(key)
        if key in records and records[key].get("version") != element.get("version"):
            version_conflicts.append({"id": key, "versions": [records[key].get("version"), element.get("version")]})
            raise ValueError("Source versions changed during acquisition: " + key)
        records.setdefault(key, element)
        record_sources.setdefault(key, []).append(filename)

nodes = {key.split("/")[1]: e for key, e in records.items() if e.tag == "node"}
ways = {key.split("/")[1]: e for key, e in records.items() if e.tag == "way"}
features = []
omitted = []
relation_member_ids = set()

def tags(element):
    return {tag.get("k"): tag.get("v") for tag in element.findall("tag")}

def ref_list(element):
    return [node.get("ref") for node in element.findall("nd")]

def coord(ref):
    n = nodes[ref]
    return [float(n.get("lon")), float(n.get("lat"))]

def ring_area(ring):
    x0, y0 = ring[0]
    return sum((a[0]-x0)*(b[1]-y0)-(b[0]-x0)*(a[1]-y0) for a, b in zip(ring, ring[1:])) / 2

def orient(ring, outer):
    if (ring_area(ring) > 0) != outer:
        return list(reversed(ring))
    return ring

def inside(point, ring):
    x, y = point
    contained = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:]):
        if (ay > y) != (by > y) and x < (bx-ax)*(y-ay)/(by-ay)+ax:
            contained = not contained
    return contained

def stitch(parts):
    remaining = [list(part) for part in parts]
    rings = []
    while remaining:
        ring = remaining.pop(0)
        while ring[-1] != ring[0]:
            matches = []
            for i, part in enumerate(remaining):
                if part[0] == ring[-1]: matches.append((i, False))
                elif part[-1] == ring[-1]: matches.append((i, True))
            if len(matches) != 1:
                raise ValueError("Unclosed or ambiguous source ring")
            index, reverse = matches[0]
            part = remaining.pop(index)
            if reverse: part.reverse()
            ring.extend(part[1:])
        if len(ring) < 4 or len(set(ring[:-1])) < 3:
            raise ValueError("Degenerate source ring")
        rings.append(ring)
    return rings

def kind(t, element_type):
    if t.get("building") not in (None, "no") or t.get("building:part") not in (None, "no"):
        return "building"
    if t.get("highway"):
        return "crossing" if t["highway"] == "crossing" else "road_node" if element_type == "node" else "road"
    if t.get("amenity") in {"school", "kindergarten", "college", "university"}: return "school"
    if t.get("leisure") in {"park", "garden"}: return "park"
    if t.get("leisure") in {"pitch", "track", "sports_centre", "stadium"}: return "sports_ground"
    if t.get("leisure") == "playground": return "playground"
    if t.get("waterway"): return "waterway"
    if t.get("natural") == "water": return "waterbody"
    if t.get("landuse"): return "landuse"
    if t.get("natural"): return "terrain"
    if t.get("entrance"): return "entrance"
    if t.get("barrier"): return "barrier"
    if t.get("railway"): return "railway"
    if t.get("place") == "square": return "public_space"
    if t.get("boundary"): return "boundary"
    return "poi"

def properties(element):
    key = element.tag + "/" + element.get("id")
    t = tags(element)
    p = {"kind": kind(t, element.tag), "osmType": element.tag, "osmId": element.get("id"), "osmVersion": int(element.get("version")), "osmTimestamp": element.get("timestamp"), "revision": key + "@" + element.get("version"), "sourceURL": "https://www.openstreetmap.org/" + key, "sourceFiles": record_sources[key], "tags": t, "geometryEvidence": "osm-source-outline" if element.tag != "node" else "osm-source-point", "facadeEvidence": "not-reviewed"}
    if "name" in t: p["name"] = t["name"]
    if p["kind"] == "building":
        p["heightEvidence"] = "osm-tag" if "height" in t or "building:levels" in t else "unknown"
    if key == "way/462026535":
        p["reviewWarnings"] = ["OSM school name duplicates Wonbong Middle School but conflicts with the independently verified school anchor. Do not use this feature as that school without further verification."]
    if key == "way/462026540":
        p["reviewWarnings"] = ["OSM calls this area Yongam Jugong 1, but it contains twelve unlabeled apartment footprints. Official unit counts suggest the source outline may combine complexes 1 and 2. The boundary and individual building numbers are not verified."]
    if key.startswith("way/") and 452961488 <= int(element.get("id")) <= 452961499:
        p["reviewWarnings"] = ["The OSM source footprint has no building number. Independently reviewed place annotations, if present, are kept separately in places.json rather than altering these source tags."]
    return p

def emit(element, geometry, extras=None):
    key = element.tag + "/" + element.get("id")
    p = properties(element)
    if extras: p.update(extras)
    features.append({"type": "Feature", "id": key, "properties": p, "geometry": geometry})

# Fully reconstruct multipolygons before individual ways so source member rings
# are not drawn twice. Parent route relations and city-wide boundaries are kept
# in raw XML, not mistaken for complete neighborhood outlines.
for key in sorted(base_keys):
    element = records[key]
    if element.tag != "relation": continue
    t = tags(element)
    if t.get("type") != "multipolygon":
        missing = [m.get("type") + "/" + m.get("ref") for m in element.findall("member") if m.get("type") + "/" + m.get("ref") not in records]
        omitted.append({"id": key, "reason": "Non-area relation retained in raw OSM only; not a reconstructed local outline.", "relationType": t.get("type"), "missingMemberCount": len(missing)})
        continue
    try:
        member_data = []
        parts = {"outer": [], "inner": []}
        for member in element.findall("member"):
            role = member.get("role") or "outer"
            if member.get("type") != "way" or role not in parts:
                raise ValueError("Unsupported polygon member role or type")
            ref = member.get("ref")
            way = ways[ref]
            refs = ref_list(way)
            for node_ref in refs: coord(node_ref)
            parts[role].append(refs)
            member_data.append({"type": "way", "ref": ref, "role": role, "version": int(way.get("version"))})
        outer_refs, inner_refs = stitch(parts["outer"]), stitch(parts["inner"])
        if not outer_refs: raise ValueError("No exterior ring")
        outer = [[coord(ref) for ref in ring] for ring in outer_refs]
        inner = [[coord(ref) for ref in ring] for ring in inner_refs]
        if any(abs(ring_area(ring)) < 1e-14 for ring in outer+inner): raise ValueError("Zero-area ring")
        polygons = [[orient(ring, True)] for ring in outer]
        for ring in inner:
            containers = [i for i, shell in enumerate(outer) if inside(ring[0], shell)]
            if not containers: raise ValueError("Unassigned source inner ring")
            parent = min(containers, key=lambda i: abs(ring_area(outer[i])))
            polygons[parent].append(orient(ring, False))
        geometry = {"type": "Polygon", "coordinates": polygons[0]} if len(polygons) == 1 else {"type": "MultiPolygon", "coordinates": polygons}
        emit(element, geometry, {"osmMembers": member_data, "sourceRingNodeRefs": {"outer": outer_refs, "inner": inner_refs}})
        relation_member_ids.update("way/" + m["ref"] for m in member_data)
    except (KeyError, ValueError) as error:
        omitted.append({"id": key, "reason": str(error), "relationType": "multipolygon"})

for key in sorted(base_keys):
    element = records[key]
    t = tags(element)
    if element.tag == "relation" or not t: continue
    if key in relation_member_ids: continue
    if t.get("boundary") == "administrative":
        omitted.append({"id": key, "reason": "Administrative boundary fragments are retained in raw OSM only; extraction rectangle is not a legal neighborhood boundary."})
        continue
    if element.tag == "node":
        emit(element, {"type": "Point", "coordinates": coord(element.get("id"))})
        continue
    refs = ref_list(element)
    if len(refs) < 2:
        omitted.append({"id": key, "reason": "Source way has fewer than two nodes"}); continue
    try: coordinates = [coord(ref) for ref in refs]
    except KeyError as error:
        omitted.append({"id": key, "reason": "Missing source node " + str(error)}); continue
    closed = refs[0] == refs[-1] and len(refs) >= 4
    area_tag = t.get("area") == "yes" or (not t.get("highway") and any(k in t for k in ["building", "building:part", "landuse", "leisure", "amenity"])) or t.get("natural") in {"water", "wood", "scrub", "grassland", "wetland", "beach"} or t.get("place") == "square"
    polygon = closed and area_tag and t.get("area") != "no"
    if polygon and abs(ring_area(coordinates)) < 1e-14:
        omitted.append({"id": key, "reason": "Zero-area source ring"}); continue
    geometry = {"type": "Polygon", "coordinates": [orient(coordinates, True)]} if polygon else {"type": "LineString", "coordinates": coordinates}
    emit(element, geometry, {"osmNodeRefs": refs})

features.sort(key=lambda f: (f["properties"]["osmType"], int(f["properties"]["osmId"])))
assert len({f["id"] for f in features}) == len(features)

def positions(value):
    if isinstance(value, list) and len(value) == 2 and all(isinstance(x, (int, float)) for x in value):
        yield value
    else:
        for child in value: yield from positions(child)

all_positions = [point for f in features for point in positions(f["geometry"]["coordinates"])]
assert all(math.isfinite(x) and math.isfinite(y) and -180 <= x <= 180 and -90 <= y <= 90 for x, y in all_positions)
actual_bbox = [min(p[0] for p in all_positions), min(p[1] for p in all_positions), max(p[0] for p in all_positions), max(p[1] for p in all_positions)]
holes = 0
for feature in features:
    geometry = feature["geometry"]
    polygons = [geometry["coordinates"]] if geometry["type"] == "Polygon" else geometry["coordinates"] if geometry["type"] == "MultiPolygon" else []
    for polygon in polygons:
        holes += len(polygon)-1
        for index, ring in enumerate(polygon):
            assert len(ring) >= 4 and ring[0] == ring[-1], feature["id"]
            assert (ring_area(ring) > 0) == (index == 0), feature["id"]

notes = [
    "OSM is mapped source evidence, not a survey of every current facade or building use. Unmapped gaps remain empty.",
    "The requested bounding box is an acquisition extent, not a verified legal or administrative Yongam-dong boundary.",
    "Whole source ways and relation holes are preserved; some coordinates extend beyond the requested rectangle. Apply display clipping without replacing source geometries.",
    "No synthetic roads, building footprints, heights, floors, door positions or administrative boundaries were added.",
    "Most mapped buildings lack height and floor tags. Any renderer default is a visualization assumption and must remain separate from source data.",
    "The duplicate Wonbong school name and the combined Jugong 1/2 area require independent verification; see per-feature reviewWarnings.",
    "OSM basketball node/9130230462 is a point inside Manggol park. It does not establish the court footprint or dimensions.",
    "No DEM was acquired for this version. Map coordinates contain no terrain surface; the runtime uses a flat ground plane and must label it as an approximation.",
]
collection = {"type": "FeatureCollection", "name": "Yongam-dong source map extract", "bbox": actual_bbox, "attribution": ATTRIBUTION, "license": LICENSE_URL, "metadata": {"requestedBBox": REQUESTED_BBOX, "coordinateOrder": "longitude, latitude", "crs": "WGS84 / EPSG:4326", "sourceFiles": source_records, "geometryTransform": "Coordinates preserved. Ring direction normalized for GeoJSON. Multipolygon members joined only at identical OSM node IDs. No inferred geometry.", "notes": notes}, "features": features}
(ROOT / "world.geojson").write_text(json.dumps(collection, ensure_ascii=False, separators=(",", ":"))+"\n")
base_elements = [records[key] for key in base_keys]
report = {
    "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "rawCounts": dict(Counter(e.tag for e in base_elements)),
    "mergedCounts": dict(Counter(e.tag for e in records.values())),
    "featureCount": len(features), "geometryCounts": dict(Counter(f["geometry"]["type"] for f in features)),
    "kindCounts": dict(Counter(f["properties"]["kind"] for f in features)),
    "rawHighwayWays": sum(e.tag == "way" and "highway" in tags(e) for e in base_elements),
    "buildingFootprints": sum(f["properties"]["kind"] == "building" and f["geometry"]["type"] in {"Polygon", "MultiPolygon"} for f in features),
    "buildingHeightEvidence": dict(Counter(f["properties"].get("heightEvidence") for f in features if f["properties"]["kind"] == "building")),
    "sourceNodeReferencesMissing": sum(ref not in nodes for e in records.values() if e.tag == "way" for ref in ref_list(e)),
    "multipolygonCount": sum(f["properties"]["osmType"] == "relation" for f in features), "innerRingsPreserved": holes,
    "sourceVersionConflicts": version_conflicts, "requestedBBox": REQUESTED_BBOX, "geometryBBox": actual_bbox,
    "sourceFiles": source_records, "omitted": omitted, "notes": notes,
}
(ROOT / "conversion-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n")
print(json.dumps({key: report[key] for key in ["rawCounts", "mergedCounts", "featureCount", "geometryCounts", "kindCounts", "rawHighwayWays", "buildingFootprints", "buildingHeightEvidence", "sourceNodeReferencesMissing", "multipolygonCount", "innerRingsPreserved", "geometryBBox"]}, ensure_ascii=False, indent=2))
print("omitted", len(omitted), "multipolygon errors", sum(row.get("relationType") == "multipolygon" for row in omitted))
print("world.geojson bytes", (ROOT / "world.geojson").stat().st_size)

# Independently compare the serialized result with the preserved source objects.
result = json.loads((ROOT / "world.geojson").read_text())
original_positions = {tuple(coord(ref)) for ref in nodes}
new_positions = []
changed_ways = []
all_tags_match = True
for feature in result["features"]:
    element = records[feature["id"]]
    all_tags_match &= feature["properties"]["tags"] == tags(element)
    new_positions.extend([feature["id"], point] for point in positions(feature["geometry"]["coordinates"]) if tuple(point) not in original_positions)
    if element.tag == "way":
        original = [coord(ref) for ref in ref_list(element)]
        g = feature["geometry"]
        output = g["coordinates"][0] if g["type"] == "Polygon" else g["coordinates"]
        if output != original and output != list(reversed(original)):
            changed_ways.append(feature["id"])
assert all_tags_match and not new_positions and not changed_ways
assert not any(row.get("relationType") == "multipolygon" for row in omitted), "A source multipolygon was not reconstructed"
roads = [f for f in result["features"] if f["properties"]["osmType"] == "way" and "highway" in f["properties"]["tags"]]
graph = defaultdict(set)
for road in roads:
    refs = road["properties"]["osmNodeRefs"]
    for a, b in zip(refs, refs[1:]):
        graph[a].add(b); graph[b].add(a)
seen = set()
components = []
for node in graph:
    if node in seen: continue
    seen.add(node); stack = [node]; size = 0
    while stack:
        current = stack.pop(); size += 1
        for neighbor in graph[current]:
            if neighbor not in seen:
                seen.add(neighbor); stack.append(neighbor)
    components.append(size)
lookup = {f["id"]: f for f in result["features"]}
anchor_checks = []
for name, key, point in [
    ("용암초등학교", "way/453250812", [127.508077, 36.613931]),
    ("원봉중학교", "way/453250803", [127.505678, 36.614134]),
    ("청석고등학교", "way/453250808", [127.5061118, 36.6152126]),
]:
    contained = inside(point, lookup[key]["geometry"]["coordinates"][0])
    assert contained, key
    anchor_checks.append({"name": name, "featureId": key, "anchorLonLat": point, "anchorInsideSourceFootprint": contained})
court_inside = inside(lookup["node/9130230462"]["geometry"]["coordinates"], lookup["way/462046051"]["geometry"]["coordinates"][0])
assert court_inside
validation = {
    "validatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "worldGeoJSONSha256": hashlib.sha256((ROOT / "world.geojson").read_bytes()).hexdigest(),
    "features": len(features), "allTagsMatchRawOSM": all_tags_match,
    "inventedCoordinateCount": len(new_positions), "changedWayGeometryCount": len(changed_ways), "unclosedPolygonRingCount": 0,
    "uniqueSourceIdCount": len({f["id"] for f in features}),
    "buildingFeatureCount": report["buildingFootprints"],
    "buildingExteriorRingCount": sum(len(f["geometry"]["coordinates"]) if f["geometry"]["type"] == "MultiPolygon" else 1 for f in features if f["properties"]["kind"] == "building"),
    "schoolAmenityCounts": dict(Counter(f["properties"]["tags"].get("amenity") for f in features if f["properties"]["kind"] == "school")),
    "parkLeisureCounts": dict(Counter(f["properties"]["tags"].get("leisure") for f in features if f["properties"]["kind"] == "park")),
    "roadGraph": {"wayCount": len(roads), "originalNodeCount": len(graph), "connectedComponents": len(components), "largestComponentNodeCount": max(components), "note": "Edges follow consecutive source OSM node IDs. No geometric crossing is joined unless OSM shares the node ID. Disconnected components are not patched."},
    "schoolAnchorChecks": anchor_checks, "manggolBasketballPointInsidePark": court_inside,
    "geometryReviewScope": "Source integrity and topology closure only. Facades, dimensions, current use, terrain elevations and walkability were not verified by this conversion audit.",
}
(ROOT / "validation.json").write_text(json.dumps(validation, ensure_ascii=False, indent=2)+"\n")
print("PASS source archives, exact source tags and coordinates, shared road nodes, ring closure, schools and park point")
