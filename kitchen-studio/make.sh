set -e
mkdir -p tests
node pigments.cjs
blender -b --factory-startup -t 3 --python-exit-code 1 -P build.py >tests/build.log 2>&1 || { tail -25 tests/build.log;exit 1; }
grep -E '^Fit|^Support|^Checked|^MODEL' tests/build.log
