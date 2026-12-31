"""Explicit checkpoints and verified archives for the independent kitchen branch."""
import argparse
from base64 import b64decode
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import shutil
import subprocess
import zlib
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from stage_files import exports, FILES

ROOT = Path(__file__).resolve().parent
REMOTE = 'https://github.com/Ayla711/Dough-Days.git'
BRANCH = 'backup/kitchen-studio-v14'
REF = 'refs/heads/' + BRANCH
SCOPE = 'kitchen-studio/'
KIT = 'Dough-Days-kit.zip'
SUM = KIT + '.sha256'


def require(ok, reason):
    if not ok:
        raise SystemExit(reason)


def git(*args, cwd=ROOT):
    return subprocess.check_output(['git', *args], cwd=cwd).decode().strip()


def digest(data):
    return sha256(data).hexdigest()


def embedded_model(html):
    label = b'<script type="application/octet-stream" id="stages"'
    codec, _, payload = html.partition(label)[2].partition(b'>')
    body = payload.partition(b'</script>')[0]
    require(body, 'Missing embedded stages')
    require(codec in (b'', b' data-codec="deflate"'), 'Unknown stage compression')
    data = b64decode(body, validate=True)
    return zlib.decompress(data) if codec else data


def inspect_kit(path, expected, compare_source=False):
    """Check all bytes before extracting or replacing anything."""
    require(digest(path.getbuffer() if isinstance(path, BytesIO) else path.read_bytes()) == expected,
            'Archive SHA-256 mismatch')
    with ZipFile(path) as z:
        files = set(z.namelist())
        require(len(files) == len(z.namelist()), 'Duplicate entry')
        required = {'Kitchen.html', 'Dough-Days.blend', 'parts.csv',
                    'ink.html',
                    'scene.json', 'source/build.py', 'source/views.txt', 'SHA256SUMS'}
        require(required <= files, 'Incomplete kit')
        # Older archives store the same GLB as both HTML payload and file.
        if 'stages.glb' not in files:
            require('stages.glb.sha256' in files, 'Missing stages checksum')
            model = embedded_model(z.read('Kitchen.html'))
            require(digest(model) == z.read('stages.glb.sha256').decode().split()[0],
                    'Embedded GLB mismatch')
        if not set(FILES) <= files:
            html = z.read('Kitchen.html')
            for name, data in exports(html, embedded_model(html)):
                if compare_source and (ROOT/'studio'/name).exists():
                    require((ROOT/'studio'/name).read_bytes() == data, 'GLB differs: '+name)
        required_views = {'views/' + x + '.jpg' for x in z.read('source/views.txt').decode().split()}
        require(required_views and required_views <= files, 'Missing views')
        sums = {}
        for row in z.read('SHA256SUMS').decode().splitlines():
            value, name = row.split('  ', 1)
            require(not Path(name).is_absolute() and '..' not in Path(name).parts
                    and '\\' not in name and name not in sums, 'Invalid entry name')
            sums[name] = value
        require(set(sums) == files - {'SHA256SUMS'}, 'Incomplete checksum list')
        for name, value in sums.items():
            require(digest(z.read(name)) == value, 'Checksum mismatch: ' + name)
        if compare_source:
            source = {n[7:] for n in files if n.startswith('source/')}
            tracked = set(git('ls-files', '--', '.').splitlines()) - {KIT, SUM}
            require(source == tracked, 'Check archive source list: ' + str(source ^ tracked))
            for name in source:
                require(z.read('source/' + name) == (ROOT / name).read_bytes(),
                        'Source changed during backup: ' + name)
    print('Verified', len(sums), 'files,', len(required_views), 'views, SHA-256', expected)


def restore(folder):
    """Restore the last complete kit, even if the branch has newer source checkpoints."""
    folder = folder.resolve()
    require(not folder.exists(), 'Choose a new folder. Existing files will not be overwritten.')
    expected = (ROOT / SUM).read_text().split()[0]
    inspect_kit(ROOT / KIT, expected)
    folder.mkdir(parents=True, exist_ok=False)
    with ZipFile(ROOT / KIT) as z:
        z.extractall(folder)
        if 'stages.glb' not in z.namelist():
            (folder / 'stages.glb').write_bytes(embedded_model(z.read('Kitchen.html')))
        if not set(FILES) <= set(z.namelist()):
            for name, data in exports(z.read('Kitchen.html'), (folder/'stages.glb').read_bytes()):
                (folder/name).write_bytes(data)
    shutil.copyfile(ROOT / KIT, folder / KIT)
    print('Restored', folder / 'Kitchen.html')


def remote_head():
    return git('ls-remote', '--exit-code', REMOTE, REF).split()[0]


def check_branch():
    require(git('branch', '--show-current') == BRANCH and
            git('rev-parse', '--show-prefix') == SCOPE, 'Wrong branch or directory')
    require(git('remote', 'get-url', '--push', '--all', 'origin') == REMOTE, 'Wrong remote')
    base = remote_head()
    git('merge-base', '--is-ancestor', base, 'HEAD')
    # Reject any unrelated path, even if it was reverted in a subsequent local commit.
    changed = git('log', '-m', '--format=', '--name-only', '--no-renames', base + '..HEAD').splitlines()
    staged = git('diff', '--cached', '--name-only', '--no-renames').splitlines()
    require(all(not p or p.startswith(SCOPE) for p in changed + staged),
            'Refusing to push changes outside kitchen-studio/')
    require(not git('diff', '--name-only', '--', '.') and
            not git('ls-files', '--others', '--exclude-standard', '--', '.'),
            'Review and stage every intended source file first. Move scratch files outside the project.')
    return base, staged


def checkpoint(message, archive=False):
    base, staged = check_branch()
    if archive:
        require(set(staged) <= {SCOPE + KIT, SCOPE + SUM}, 'Source changed while packaging')
    else:
        require(not {SCOPE + KIT, SCOPE + SUM}.intersection(staged), 'Use backup for an archive')
    if staged:
        git('commit', '-m', message)
    head = git('rev-parse', 'HEAD')
    if head != base:
        git('-c', 'http.postBuffer=130000000', '-c', 'http.version=HTTP/1.1',
            'push', '--no-follow-tags', 'origin', head + ':' + REF)
    require(remote_head() == head, 'Remote revision mismatch')
    print('Remote checkpoint', BRANCH, head, flush=True)
    return head


def read_back(head):
    # Use a fresh object database so the test cannot pass with just a local copy.
    with TemporaryDirectory() as tmp:
        dest = Path(tmp)
        git('init', '-q', cwd=dest)
        git('remote', 'add', 'origin', REMOTE, cwd=dest)
        git('fetch', '--depth=1', '--filter=blob:none', '--no-tags', 'origin', REF, cwd=dest)
        require(git('rev-parse', 'FETCH_HEAD', cwd=dest) == head, 'Remote changed')
        # Read the freshly fetched blob into memory. Avoid a second
        # 100 MB checkout on the same filesystem as the git object store.
        expected = git('show', 'FETCH_HEAD:' + SCOPE + SUM, cwd=dest).split()[0]
        blob = subprocess.check_output(['git','show','FETCH_HEAD:' + SCOPE + KIT],cwd=dest)
        inspect_kit(BytesIO(blob), expected, compare_source=True)
        require((ROOT / KIT).read_bytes() == blob, 'Remote differs')
    print('Verified remote archive', head)


def backup(message):
    checkpoint(message)
    for script in ('verify', 'kit'):
        subprocess.run(['npm', 'run', script], check=True, cwd=ROOT)
    path = ROOT / 'studio' / KIT
    require(path.stat().st_size < 100*1024**2, 'Kit exceeds GitHub file size limit')
    expected = digest(path.read_bytes())
    inspect_kit(path, expected, compare_source=True)
    # pack.py publishes by atomic replacement. Link the verified bytes
    # into the checkout without keeping two 100 MB copies on small disks.
    with TemporaryDirectory(dir=ROOT / 'studio') as folder:
        pending = Path(folder) / KIT
        try:
            pending.hardlink_to(path)
        except OSError:
            shutil.copyfile(path, pending)
        pending.replace(ROOT / KIT)
    (ROOT / SUM).write_text(expected + '  ' + KIT + '\n')
    git('add', '--', KIT, SUM)
    head = checkpoint('Archive verified kitchen kit for ' + git('rev-parse', '--short', 'HEAD'), True)
    read_back(head)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    cmd = parser.add_subparsers(dest='mode', required=True)
    for name in ('checkpoint', 'backup'):
        cmd.add_parser(name).add_argument('message', nargs='?', default='Save kitchen studio progress')
    cmd.add_parser('restore').add_argument('folder', type=Path)
    cmd.add_parser('verify-remote')
    args = parser.parse_args()
    if args.mode == 'restore':
        restore(args.folder)
    elif args.mode == 'verify-remote':
        read_back(git('rev-parse', 'HEAD'))
    elif args.mode == 'checkpoint':
        checkpoint(args.message)
    else:
        backup(args.message)
