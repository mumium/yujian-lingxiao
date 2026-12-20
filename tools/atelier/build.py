"""blender -b --factory-startup --python-exit-code 1 -P tools/atelier/build.py -- drake [--draft]"""
from pathlib import Path
import sys,importlib
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import Book
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
available=['abyss','drake','guardians','phoenix','frost','portrait','robes','relics','marauder','whale','gardens','eaves','junk','harbour','karst']
for name in [x for x in args if x!='--draft'] or available:
    if name not in available and name!='immortal':raise ValueError(name)
    importlib.import_module(name).assemble(Book(name,'--draft' in args))
