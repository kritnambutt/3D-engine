"""Runs a script of this folder in the installed Blender, without a window and without `pip install bpy`:

  blender -b --factory-startup --python-exit-code 1 -P run.py -- build.py front face
  blender -b --factory-startup --python-exit-code 1 -P run.py -- fit.py all job.json 2 "what I changed"

On a Mac blender is /Applications/Blender.app/Contents/MacOS/Blender. cv2 and scipy come from a .venv beside this file, made with the same
Python version as Blender's own, and with its numpy version (Blender prints both in its Python console)."""
import sys, os, glob, runpy
HERE = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not A: raise SystemExit(__doc__)
sys.path.insert(0, HERE); sys.path += glob.glob(HERE + '/.venv/lib/python3*/site-packages') + glob.glob(HERE + '/.venv/Lib/site-packages')
if os.name == 'posix':                               # fit.py starts copies of itself with sys.executable: that has to be this way of running too
    import shlex, bpy; sh = os.path.join(HERE, '.run.sh'); t = f'#!/bin/sh\nexec {shlex.quote(bpy.app.binary_path)} -b --factory-startup --python-exit-code 1 -P {shlex.quote(os.path.join(HERE, "run.py"))} -- "$@"\n'
    if not os.path.exists(sh) or open(sh).read() != t: open(sh, 'w').write(t); os.chmod(sh, 0o755)
    sys.executable = sh
sys.argv = A; runpy.run_path(A[0] if os.path.isabs(A[0]) else os.path.join(HERE, A[0]), run_name='__main__')
