import json, sys
L = json.load(open('/tmp/weltreise.json'))
import os; p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/levels/alle-welten.js')
s = open(p).read().split('\n')
a = next(i for i, l in enumerate(s) if l.startswith('const KARTE4 = ['))
b = next(i for i in range(a, len(s)) if s[i] == '].join("\\n");')
body = [ '  ' + json.dumps(l, ensure_ascii=False) + ',' for l in L]
body[-1] = body[-1][:-1]
s = s[:a + 1] + body + s[b:]
open(p, 'w').write('\n'.join(s))
