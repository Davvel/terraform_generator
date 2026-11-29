"""Rasterize the traced walking surface; run from the project root with Pillow."""
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
TRACE = json.loads((ROOT / 'levels/1.ground.trace.json').read_text())
SCENE = json.loads((ROOT / 'levels/1.v5.json').read_text())
width, height = SCENE['walkability']['width'], SCENE['walkability']['height']
world_width, world_height = SCENE['size']
ref_width, ref_height = TRACE['referenceSize']
alpha = Image.new('L', (width, height))
draw = ImageDraw.Draw(alpha)

def trace(points, value):
    draw.polygon([(round(x*width/ref_width),round(y*height/ref_height)) for x,y in points], fill=value)

for polygon in TRACE['clearings']:
    trace(polygon, 255)
for polygon in TRACE['obstacles']:
    trace(polygon, 0)
for placement in SCENE['placements']:
    if not (block := placement.get('groundBlock')):
        continue
    if 'polygon' in block:
        draw.polygon([(x*width/world_width, y*height/world_height) for x,y in block['polygon']], fill=0)
        continue
    x, y = placement['x'] + block.get('dx', 0), placement['y'] + block.get('dy', 0)
    rx, ry = block['rx'], block['ry']
    draw.ellipse(((x-rx)*width/world_width,(y-ry)*height/world_height,
                  (x+rx)*width/world_width,(y+ry)*height/world_height), fill=0)

output = Image.new('RGBA', alpha.size, SCENE['walkability']['displayColor'])
output.putalpha(alpha)
output.save(ROOT / 'assets/landscapes' / SCENE['walkability']['image'], optimize=True)
