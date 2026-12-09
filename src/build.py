# Rebuild ../index.html from src.html + engine.js + lessons.js:  python3 src/build.py
import os
d = os.path.dirname(os.path.abspath(__file__))
rd = lambda f: open(os.path.join(d, f)).read()
html = rd('src.html').replace('/*ENGINE*/', rd('engine.js')).replace('/*LESSONS*/', rd('lessons.js'))
open(os.path.join(d, '..', 'index.html'), 'w').write(html)
print('built index.html')
