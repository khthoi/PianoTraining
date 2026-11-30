# -*- coding: utf-8 -*-
"""Sinh website Piano Training từ các file HTML gốc trong từng thư mục bài.

Chạy:  python tools/build_site.py
Kết quả: index.html (trang chủ) + songs/<slug>/index.html (trang từng bài).
Giao diện và engine dùng chung nằm ở assets/song.css, assets/site.css, assets/engine.js
(tách từ "06 - Columbina's Lullaby/HTML/columbina-lullaby.html").
Nội dung chữ và dữ liệu nốt của mỗi bài được chép NGUYÊN VĂN từ file gốc, không gõ lại.
"""
import os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,500;0,600;1,500'
         '&family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap">')
CREDIT_OLD = 'nhúng sẵn trong trang'
CREDIT_NEW = 'dùng chung cho cả website'

SONGS = [
    dict(no='01', slug='river-flow-in-you', name='River Flow in You', kind='legacy',
         src="01 - River Flow in You/HTML/river-flow-in-you-bang-ngon-tay.html"),
    dict(no='02', slug='noi-nay-co-anh', name='Nơi Này Có Anh', kind='legacy',
         src="02 - Noi Nay Co Anh/HTML/noi-nay-co-anh.html"),
    dict(no='03', slug='dong-mien', name='Đông Miên', kind='new',
         src="03 - Dong Mien/HTML/dong-mien.html"),
    dict(no='04', slug='lan-dinh-tu', name='Lan Đình Tự', kind='new',
         src="04 - Lan Dinh Tu/HTML/lan-dinh-tu.html"),
    dict(no='05', slug='mondstadt-night', name='Mondstadt Night', kind='new',
         src="05 - Mondstadt Night/HTML/mondstadt-night.html"),
    dict(no='06', slug='columbina-lullaby', name="Columbina's Lullaby", kind='new',
         src="06 - Columbina's Lullaby/HTML/columbina-lullaby.html"),
    dict(no='07', slug='dawn-winery', name='Dawn Winery', kind='new',
         src="07 - Dawn Winery/HTML/dawn-winery.html"),
]


def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()


def write(rel, text):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def one(pattern, text, flags=re.S | re.M):
    m = re.findall(pattern, text, flags)
    assert len(m) == 1, (pattern, len(m))
    return m[0]


def split_source(src):
    """-> (title, body, data, engine) của một file gốc."""
    title = one(r'<title>(.*?)</title>', src)
    b0 = src.index('<div class="wrap">')
    s0 = src.index('<script>\n', b0)
    e0 = src.index('\n(function(){', s0)
    e1 = src.index('</script>', e0)
    return title, src[b0:s0].rstrip() + '\n', src[s0 + len('<script>\n'):e0].rstrip() + '\n', src[e0:e1]


# ---------------------------------------------------------------- phần riêng từng bài
SCALE_PED = "for(const b in PED)PED[b]=PED[b].map(function(r){return [r[0]*U16,r[1]*U16];});\n"


def tail_new(song, data, engine):
    """Bài 03–07: lấy POS / HAIR / SECTIONS / quy tắc ♮ từ engine cũ, quy đổi đơn vị về tick của engine mới."""
    slug = song['slug']
    pos = one(r'^var POS=(\{.*\});$', engine, re.M)
    sections = one(r'^var SECTIONS=(\[\n.*?\]\]);$', engine)
    hair = one(r'^var DYN=.*?,HAIR=(\{.*?\});$', engine) if re.search(r'^var DYN=', engine, re.M) else 'HAIR'
    # quy tắc ghi ♮: lấy từ nmShow của file gốc; bài 05 viết thẳng trong engine cũ
    m = re.search(r'function nmShow\(n\)\{return (/.*?/)\.test\(n\)', engine)
    nat = m.group(1) if m else {'mondstadt-night': r'/^B\d$/'}.get(slug, 'null')
    extra, pre = '', ''
    if slug == 'dong-mien':
        # engine cũ: 1 đơn vị = móc kép, 1 ô = 16; rit., sắc thái nằm trong engine -> chuyển thành dữ liệu
        pre = ("const BPM=65,U16=6,BL=96,BEATU=24,BEATS=4;\n" + SCALE_PED +
               "// tốc độ: ♩=65, chậm dần từ ô 34 tới ô 37 (u tính theo móc kép như bản gốc)\n"
               "function bpmAtU(U){var u=U/U16,s34=33*16,s37=36*16;if(u<s34)return 65;if(u<s37)return 65-(65-50)*(u-s34)/(s37-s34);return 48;}\n"
               "function dynAtU(U){var u=U/U16,b=Math.floor(u/16)+1,x=u-(b-1)*16;\n"
               "  var base=b>=34?0.42:b>=30?0.74:b>=18?0.56:0.44;\n"
               "  if(b===24){base+= x<8? 0.14*x/8 : 0.14*(16-x)/8;}\n"
               "  if(b===29){base=0.56+(0.74-0.56)*x/16;}\n"
               "  if(b===33){base=0.74-(0.74-0.42)*x/16;}\n"
               "  return base;}\n"
               "const DYNTXT=DYN;\n"
               "function dynLabelB(b){var d='';for(var k in DYN){if(+k<=b)d=DYN[k];}return d.replace(' · rit.','')+(b>=34?' · rit.':'')+(HAIR[b]?'  '+HAIR[b]:'');}\n")
        extra = ',TAIL:0'
    elif slug == 'lan-dinh-tu':
        pre = ("const U16=6,BL=96,BEATU=24,BEATS=4;\n" + SCALE_PED +
               "function bpmAtU(u){return BPM;}\n"
               "function dynAtU(u){return 0.56;}\n"
               "const DYNTXT={1:\"mp (gợi ý)\"};\n"
               "function dynLabelB(b){return 'mp (gợi ý)';}\n")
        extra = ',TAIL:84'
    elif slug == 'mondstadt-night':
        # bản gốc tính theo móc kép (BL=12): giữ nguyên công thức, bọc lại theo tick
        pre = ("const U16=6,BL=BL0*U16,BEATU=24;\n" + SCALE_PED +
               "function bpmAtU(U){return bpmAt0(U/U16);}\n"
               "function dynAtU(U){return dynAt0(U/U16);}\n")
        extra = ',TAIL:84'
    return (pre + "const SONG={POS:" + pos + ",\nHAIR:" + hair + ",NAT:" + nat + extra + ",\nSECTIONS:" + sections + "};\n")


def data_new(song, data):
    if song['slug'] == 'mondstadt-night':
        n = len(re.findall(r'\bBL\b', data)); assert n >= 3, n
        data = re.sub(r'\bBL\b', 'BL0', data)
        assert data.count('function bpmAtU(') == 1 and data.count('function dynAtU(') == 1
        data = data.replace('function bpmAtU(', 'function bpmAt0(').replace('function dynAtU(', 'function dynAt0(')
    return data


LEGACY = {
    'river-flow-in-you': dict(bpm=60, tempos=[(30, '30 – tập chậm'), (45, '45'), (60, '60 – gốc')], shift=0,
                              credit='Bản nhạc không in số ngón, pedal và sắc thái: số ngón, pedal (đổi mỗi nửa ô) và độ to trên trang là gợi ý.'),
    'noi-nay-co-anh': dict(bpm=75, tempos=[(45, '45 – tập chậm'), (60, '60'), (75, '75 – gốc')], shift=1,
                           credit='Bản nhạc không in số ngón và sắc thái: số ngón và độ to trên trang là gợi ý. Pedal đổi theo hợp âm (mỗi nửa ô). Khi phát cả bài, trang đàn theo đúng thứ tự có dấu quay lại.'),
}


def tail_legacy(song, engine):
    """Bài 01–02 (bản cũ, 1 đơn vị = móc ba, ô ghi trong SCORE): chuyển sang R/L + cấu hình của engine mới."""
    cfg = LEGACY[song['slug']]
    sh = cfg['shift']  # bài 02 có ô lấy đà mang chỉ số 0 -> ô nội bộ = chỉ số + 1
    setpos = re.findall(r'^\s*(setPos\(.*\);)\s*$', engine, re.M)
    assert setpos, 'setPos'
    sections = one(r'^\s*var SECTIONS=(\[\n.*?\n\s*\]);$', engine)
    out = ("\n// ---- chuyển sang định dạng engine dùng chung (1 đơn vị dữ liệu = móc ba = 3 tick; 1 ô 4/4 = 96 tick) ----\n"
           "const R={},L={};SCORE.forEach(function(p,i){R[i+1]=p[0];L[i+1]=p[1];});\n"
           "const NBARS=SCORE.length,BPM=%d,U16=3,BL=96,BEATU=24,BEATS=4;\n"
           "// pedal gợi ý: đổi mỗi nửa ô theo hợp âm tay trái\n"
           "const PED={};for(let b=1;b<=NBARS;b++)PED[b]=[[0,48],[48,96]];\n" % cfg['bpm'])
    if sh:
        out += "PED[1]=[];\n"
    out += ("function bpmAtU(u){return BPM;}\n"
            "function dynAtU(u){return 0.56;}\n"
            "const DYNTXT={};\n"
            "function dynLabelB(b){return 'mp (gợi ý)';}\n"
            "var POS={};function setPos(bars,lab){bars.forEach(function(b){POS[b+%d]=lab;});}\n" % sh)
    out += '\n'.join(setpos) + '\n'
    if song['slug'] == 'river-flow-in-you':
        out += "POS[31]='nghỉ';POS[32]='nghỉ';\n"
        out += ("const SONG={POS:POS,HAIR:{},\nSECTIONS:" + sections +
                ".map(function(s){return [s[0],s[1],s[2]+1,s[3]+1,s[4]];})};\n")
    else:
        tag = one(r'^\s*var TAG=(\{.*?\});$', engine)
        out += ("var TAG0=" + tag + ",TAG={};Object.keys(TAG0).forEach(function(k){TAG[+k+1]=TAG0[k];});\n"
                "const SONG={POS:POS,TAG:TAG,HAIR:{},\n"
                "SEQ:PLAYORDER.map(function(i){return i+1;}),            // thứ tự phát có dấu quay lại\n"
                "label:function(b){return BARNAME(b-1);},                // ô nội bộ 1 = ô lấy đà\n"
                "SECTIONS:" + sections + ".map(function(s){return [s[0],s[1],s[2]+1,s[3]+1,s[4]];})};\n")
    return out


def player_block(nlabel, tempos):
    """Khối bàn phím + trình phát, lấy nguyên từ trang Columbina rồi đổi tốc độ và số ô."""
    col = read(SONGS[5]['src'])
    a = col.index('  <div class="kb-box" id="kbbox">')
    b = col.index('\n\n  <h2>Cách đọc bảng</h2>', a)
    blk = col[a:b]
    opts = ''.join('<option value="%d"%s>%s</option>' % (v, ' selected' if i == len(tempos) - 1 else '', t)
                   for i, (v, t) in enumerate(tempos))
    blk, n = re.subn(r'<select id="tempo">.*?</select>', lambda m: '<select id="tempo">' + opts + '</select>', blk)
    assert n == 1
    assert blk.count('</b>/43 ·') == 1
    return blk.replace('</b>/43 ·', '</b>/%s ·' % nlabel)


def body_legacy(song, body):
    cfg = LEGACY[song['slug']]
    # 1) bỏ khối bàn phím cũ (không có trình phát), giữ lại đoạn mô tả và lời chú
    a = body.index('  <h2>Bàn phím: các phím dùng trong bài</h2>')
    k = body.index('<div class="kb-box">', a)
    b = body.index('\n  </div>\n', k) + len('\n  </div>\n')
    old = body[a:b]
    desc = one(r'<h2>Bàn phím: các phím dùng trong bài</h2>\s*(<p>.*?</p>)', old)
    hint = one(r'<div class="kb-hint">(.*?)</div>', old)
    body = body[:a] + body[b:]
    # 2) chèn bàn phím + trình phát ngay sau khối .facts như trang Columbina
    f = body.index('<div class="facts">')
    fe = body.index('\n  </div>\n', f) + len('\n  </div>\n')
    nlabel = '32' if song['slug'] == 'river-flow-in-you' else '25'
    ins = ('\n' + player_block(nlabel, cfg['tempos']) + '\n  ' + desc + '\n  <p>' + hint + '</p>\n')
    body = body[:fe] + ins + body[fe:]
    # 3) lời dẫn: thêm hướng dẫn nghe
    le = body.index('</p>', body.index('<p class="lede">'))
    body = body[:le] + ' Bấm <b>▶ Phát cả bài</b> để nghe bằng tiếng đại dương cầm thu âm thật; phím đang đàn sáng lên theo màu tay.' + body[le:]
    # 4) ghi nguồn âm thanh
    end = body.rindex('</div>')
    credit = ('  <p class="credit">Âm thanh: <b>Salamander Grand Piano V3</b> — đại dương cầm Yamaha C5 do Alexander Holm thu âm '
              '(giấy phép CC BY 3.0), 3 lớp lực đánh, ' + CREDIT_NEW + '. ' + cfg['credit'] + '</p>\n')
    return body[:end] + credit + body[end:]


# ---------------------------------------------------------------- khung trang
def nav(i):
    prev_ = SONGS[i - 1] if i > 0 else None
    next_ = SONGS[i + 1] if i < len(SONGS) - 1 else None
    p = ('<a href="../%s/index.html" rel="prev">‹ %s · %s</a>' % (prev_['slug'], prev_['no'], html.escape(prev_['name']))) if prev_ else '<span></span>'
    n = ('<a href="../%s/index.html" rel="next">%s · %s ›</a>' % (next_['slug'], next_['no'], html.escape(next_['name']))) if next_ else '<span></span>'
    return ('<nav class="sitenav" aria-label="Điều hướng">\n  <a class="home" href="../../index.html">← Tất cả bài nhạc</a>\n'
            '  <span class="pn">%s%s</span>\n</nav>\n' % (p, n))


def page(i, song, title, body, script):
    return ('<!DOCTYPE html>\n<html lang="vi">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
            '<title>%s · Piano Training</title>\n%s\n'
            '<link rel="stylesheet" href="../../assets/song.css">\n<link rel="stylesheet" href="../../assets/site.css">\n'
            '</head>\n<body>\n%s\n%s\n<script>\n%s</script>\n<script src="../../assets/engine.js"></script>\n</body>\n</html>\n'
            % (html.escape(title), FONTS, nav(i), body, script))


def strip_tags(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s)).strip()


def card_info(body, script):
    eyebrow = strip_tags(one(r'<div class="eyebrow">(.*?)</div>', body))
    def fact(label):
        m = re.search(r'<span><b>%s:</b>(.*?)</span>' % label, body, re.S)
        return strip_tags(m.group(1)) if m else ''
    meter = re.split(r'[ ,(]', fact('Nhịp'))[0]
    tempo = re.match(r'[^,(;]*', fact('Tốc độ')).group(0).strip()
    return eyebrow, meter, tempo


def build():
    cards = []
    for i, song in enumerate(SONGS):
        src = read(song['src'])
        title, body, data, engine = split_source(src)
        if song['kind'] == 'new':
            assert body.count(CREDIT_OLD) == 1, song['slug']
            body = body.replace(CREDIT_OLD, CREDIT_NEW)
            script = data_new(song, data) + tail_new(song, data, engine)
        else:
            body = body_legacy(song, body)
            script = data + tail_legacy(song, engine)
        write('songs/%s/index.html' % song['slug'], page(i, song, title, body, script))
        nb = one(r'</b>/(\d+) ·', body)
        cards.append((song, title) + card_info(body, script) + (nb,))
        print('ok', song['slug'], len(body), len(script))
    write('index.html', index_page(cards))
    write('.nojekyll', '')


def index_page(cards):
    items = []
    for song, title, eyebrow, meter, tempo, nb in cards:
        items.append(
            '    <a class="card" href="songs/%s/index.html">\n'
            '      <span class="no">%s</span>\n'
            '      <span class="eyebrow">%s</span>\n'
            '      <h2>%s</h2>\n'
            '      <span class="meta"><span>Nhịp %s</span><span>%s</span><span>%s ô nhịp</span></span>\n'
            '      <span class="go">Mở bài tập ›</span>\n'
            '    </a>' % (song['slug'], song['no'], html.escape(eyebrow), html.escape(song['name']),
                         html.escape(meter), html.escape(tempo), nb))
    return ('<!DOCTYPE html>\n<html lang="vi">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
            '<title>Piano Training — sheet nốt, ngón tay và nghe cả bài</title>\n'
            '<meta name="description" content="Thư viện bài tập piano: từng ô nhịp ghi tên nốt tiếng Việt, số ngón, bàn phím sáng theo tay và phát bằng tiếng đại dương cầm thật.">\n'
            + FONTS + '\n<link rel="stylesheet" href="assets/song.css">\n<link rel="stylesheet" href="assets/site.css">\n'
            '</head>\n<body>\n<div class="wrap">\n'
            '  <div class="eyebrow">Piano Training</div>\n'
            '  <h1>Tập piano theo nốt và ngón tay</h1>\n'
            '  <p class="lede">Mỗi bài là một bản sheet tương tác: từng ô nhịp ghi tên nốt tiếng Việt (Đô4 = Đô giữa) kèm số ngón cho hai tay. '
            'Bấm <b>▶ Phát cả bài</b> để nghe bằng tiếng đại dương cầm thu âm thật — phím đang đàn sáng lên theo màu tay, bảng tự cuộn theo; '
            'có thể giảm tốc độ, tắt riêng từng tay, bật đếm nhịp, hoặc bấm vào một nốt / một ô để nghe riêng.</p>\n'
            '  <div class="legend">\n'
            '    <span><i class="sw" style="background:var(--rh-soft);border:1px solid var(--rh)"></i>Tay phải</span>\n'
            '    <span><i class="sw" style="background:var(--lh-soft);border:1px solid var(--lh)"></i>Tay trái</span>\n'
            '    <span><span class="fg">3</span> số ngón</span>\n'
            '    <span>%d bài</span>\n'
            '  </div>\n'
            '  <div class="cards">\n%s\n  </div>\n'
            '  <p class="credit">Âm thanh: <b>Salamander Grand Piano V3</b> — đại dương cầm Yamaha C5 do Alexander Holm thu âm (giấy phép CC BY 3.0). '
            'Bản quyền các tác phẩm thuộc về tác giả và người chuyển soạn ghi trên từng trang; trang này chỉ phục vụ việc tự tập đàn.</p>\n'
            '</div>\n</body>\n</html>\n' % (len(cards), '\n'.join(items)))


if __name__ == '__main__':
    build()
