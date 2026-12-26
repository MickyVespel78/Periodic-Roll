#!/usr/bin/env python3
"""Builds the fifteen Atomix -> models/<key>.bin. Run: python3 tools/atomix.py [keys...]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib
ALL = {}
for mod in ('atomix_land', 'atomix_air', 'atomix_serpent'):
    try: M = importlib.import_module(mod)
    except ModuleNotFoundError as e:
        if e.name != mod: raise
        continue
    ALL.update({k: f for k, f in vars(M).items() if callable(f) and k in ('dino', 'golem', 'frog', 'spider', 'scorpion', 'mammoth', 'chameleon', 'qilin', 'tortoise', 'eagle', 'rooster', 'vulture', 'bat', 'cobra', 'seaborg')})
for k in (sys.argv[1:] or ALL): ALL[k]()
