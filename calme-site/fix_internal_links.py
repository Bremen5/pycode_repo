"""内部リンクを正規URL（.html付き）に揃える。
/blog/xxx や /legal/xxx へのリンクは毎回 301 で xxx.html へ転送されているため、
リンク先を最初から .html にする。サイトのソースフォルダを引数に指定して実行:
    python3 fix_internal_links.py path/to/site
実ファイル（xxx.html）が存在するリンクだけを書き換え、何度実行しても結果は同じ。"""
import re,sys,pathlib
root=pathlib.Path(sys.argv[1])
pat=re.compile(r'''(href=["'])((?:https://calme-salon\.jp)?/(?:blog|legal)/[A-Za-z0-9_-]+)(#[^"']*)?(["'])''')
total=0
for f in root.rglob('*.html'):
    s=f.read_text(encoding='utf-8')
    def sub(m):
        path=m.group(2).replace('https://calme-salon.jp','')
        return m.group(0) if not (root/(path.lstrip('/')+'.html')).exists() else m.group(1)+m.group(2)+'.html'+(m.group(3) or '')+m.group(4)
    n=pat.sub(sub,s)
    if n!=s:
        total+=len(pat.findall(s));f.write_text(n,encoding='utf-8')
print('rewritten links in files; matched',total)
