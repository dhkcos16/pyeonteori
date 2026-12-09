"""
글꼴 서브셋 만들기 (pip install fonttools brotli 필요)

  python tools/subset-fonts.py

- Paperlogy(제목용): 앱 소스(frontend/src)에 적힌 글자 + 영문·숫자만 남겨요. 제목·큰 숫자 전용이라 수십 KB예요.
  상품명처럼 데이터에서 오는 글자에는 쓰지 마세요 (서브셋에 없는 글자는 Pretendard로 보여요).
원본: fonts-src/paperlogy/*.ttf (OFL) → frontend/src/assets/fonts/Paperlogy-*.subset.woff2
"""
import glob, os, subprocess, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
chars = {chr(c) for c in range(0x20, 0x7F)} | set('·₩%')
for f in glob.glob(os.path.join(root, 'frontend/src/**/*.ts*'), recursive=True):
    chars |= {c for c in open(f, encoding='utf8').read() if 0xAC00 <= ord(c) <= 0xD7A3 or 0x3131 <= ord(c) <= 0x3163}
text = ''.join(sorted(chars))
out = os.path.join(root, 'frontend/src/assets/fonts')
for weight in ['7Bold', '8ExtraBold']:
    src = glob.glob(os.path.join(root, f'fonts-src/paperlogy/*{weight}*.ttf'))
    if not src:
        sys.exit(f'fonts-src/paperlogy 에 Paperlogy-{weight}.ttf 가 없어요')
    dst = os.path.join(out, f'Paperlogy-{weight}.subset.woff2')
    subprocess.run(['pyftsubset', src[0], f'--text={text}', '--flavor=woff2', '--layout-features=*', f'--output-file={dst}'], check=True)
    print(dst, os.path.getsize(dst) // 1024, 'KB')
print(len(text), '글자')
