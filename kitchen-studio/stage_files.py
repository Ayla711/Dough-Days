"""Keep one copy of each mesh/texture in the offline HTML.

The two stage files are exact subsets of stages.glb's binary buffer.
Keep Blender's original headers and a byte-range index so both exports
can be rebuilt without loading Three.js or re-encoding any graphics.
"""
import base64
import hashlib
import json
from pathlib import Path
import struct
import zlib

FILES = ('Dough-Days.glb', 'Dough-Days-Serve.glb')
LABEL = b'<script type="application/json" id="exports">'


def ranges(data):
    length, = struct.unpack_from('<I', data, 12)
    scene = json.loads(data[20:20+length])
    start = length+28
    for view in scene['bufferViews']:
        pos = start+view.get('byteOffset', 0)
        yield pos, view['byteLength']


def index(folder):
    full = (folder/'stages.glb').read_bytes()
    offsets = {full[i:i+n]: i for i, n in ranges(full)}
    result = {}
    for name in FILES:
        data = (folder/name).read_bytes()
        copies = []
        for i, n in ranges(data):
            source = offsets[data[i:i+n]]
            if copies and copies[-1][0]+copies[-1][2] == source and copies[-1][1]+copies[-1][2] == i:
                copies[-1][2] += n
            else:
                copies.append([source, i, n])
        # Compress the repeated node/accessor names before base64 encoding.
        header = base64.b64encode(zlib.compress(data[:copies[0][1]], 9)).decode('ascii')
        result[name] = dict(header=header, codec='deflate', size=len(data), copies=copies,
                            sha=hashlib.sha256(data).hexdigest())
    return result


def exports(html, full):
    encoded = html.partition(LABEL)[2].partition(b'</script>')[0]
    entries = json.loads(encoded)
    for name in FILES:
        info = entries[name]
        data = bytearray(info['size'])
        header = base64.b64decode(info['header'], validate=True)
        if info.get('codec') == 'deflate':
            header = zlib.decompress(header)
        data[:len(header)] = header
        for source, dest, n in info['copies']:
            data[dest:dest+n] = full[source:source+n]
        if hashlib.sha256(data).hexdigest() != info['sha']:
            raise ValueError('Stage export mismatch: '+name)
        yield name, data


if __name__ == '__main__':
    print(json.dumps(index(Path(__file__).resolve().parent/'studio'), separators=(',', ':')))
