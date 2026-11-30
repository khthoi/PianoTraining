# Piano Training

Website tập piano: mỗi bài là một bản sheet tương tác — từng ô nhịp ghi tên nốt tiếng Việt (Đô4 = Đô giữa), số ngón cho hai tay, bàn phím sáng theo tay và phát bằng tiếng đại dương cầm thu âm thật.

## Các bài

| # | Bài | Trang |
|---|-----|-------|
| 01 | River Flow in You | `songs/river-flow-in-you/` |
| 02 | Nơi Này Có Anh | `songs/noi-nay-co-anh/` |
| 03 | Đông Miên | `songs/dong-mien/` |
| 04 | Lan Đình Tự | `songs/lan-dinh-tu/` |
| 05 | Mondstadt Night | `songs/mondstadt-night/` |
| 06 | Columbina's Lullaby | `songs/columbina-lullaby/` |
| 07 | Dawn Winery | `songs/dawn-winery/` |

## Cấu trúc

```
index.html                 trang chủ (danh sách bài)
songs/<slug>/index.html    trang từng bài: nội dung + dữ liệu nốt của bài
assets/song.css            giao diện trang bài (tách từ columbina-lullaby.html)
assets/site.css            thanh điều hướng + lưới bài ở trang chủ
assets/engine.js           engine dùng chung: bảng, bàn phím, trình phát
assets/samples/<lớp>/<phím>.mp3   mẫu tiếng piano, 3 lớp lực đánh (4, 8, 12)
tools/build_site.py        sinh index.html và songs/ từ các file gốc
NN - Tên bài/HTML, MIDI    file gốc của từng bài (bản một-file, mở trực tiếp được)
```

Toàn bộ là file tĩnh, đường dẫn tương đối, nên chạy được trên GitHub Pages (nhánh `main`, thư mục gốc).

## Chạy thử trên máy

Trang web nạp mẫu âm thanh bằng `fetch`, nên phải mở qua web server chứ không mở file trực tiếp:

```
python -m http.server 8765
```

rồi vào `http://localhost:8765/`. Muốn mở không cần server thì dùng các file gốc trong thư mục `NN - Tên bài/HTML/` (âm thanh nhúng sẵn trong file).

## Sinh lại trang

```
python tools/build_site.py
```

Script chép nguyên văn phần nội dung và dữ liệu nốt từ file gốc, gắn vào khung trang dùng chung. Thêm bài mới: tạo file gốc theo đúng định dạng của `06 - Columbina's Lullaby/HTML/columbina-lullaby.html`, thêm một dòng vào danh sách `SONGS` trong script rồi chạy lại.

## Ghi công

- Âm thanh: **Salamander Grand Piano V3** — đại dương cầm Yamaha C5 do Alexander Holm thu âm, giấy phép [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- Bản quyền các tác phẩm thuộc về tác giả và người chuyển soạn ghi trên từng trang; trang này chỉ phục vụ việc tự tập đàn.
