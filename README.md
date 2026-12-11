# Blanche Radar

Radar tin tức cho máy tính và điện thoại, dành cho người làm video YouTube về thời sự. Radar quét hơn 70 nguồn (báo, Telegram công khai, Google News), gom các bài cùng một sự kiện và chấm điểm "đáng làm video".

Miễn phí, mã nguồn mở, không cần tài khoản.

> **English:** Blanche Radar is a local, dependency-free news radar for YouTube creators. It scans 70+ RSS, public Telegram and Google News sources, clusters articles about the same event and scores them as video topics. The interface is in Vietnamese. On a phone, open https://nongducmanhbc.github.io/blanche-news-radar/ (an installable web app, rebuilt on a schedule by GitHub Actions). On a computer, download the repo, then run `start.cmd` (Windows, fetches Node.js by itself) or `sh start.sh` (macOS/Linux, needs Node.js 20+) and open http://127.0.0.1:4710. MIT license.

![Giao diện Blanche Radar](docs/screenshot.png)

## Chọn bản nào

| | Điện thoại / trình duyệt | Máy tính |
|---|---|---|
| Cài đặt | không cần, mở link | tải về, bấm đúp |
| Xem tin, lọc, lưu, gửi tin cho AI | có | có |
| Quét tin | GitHub tự quét, mỗi lượt cách nhau khoảng 30–60 phút | máy bạn tự quét, 20 phút một lần |
| Nhờ ChatGPT lên ý tưởng, mở tab Claude | không | có |
| Thêm nguồn tin, đổi cách chấm điểm | không | có |

## Dùng trên điện thoại

Mở **https://nongducmanhbc.github.io/blanche-news-radar/** hoặc quét mã:

<img src="docs/app-qr.png" width="180" alt="Mã QR mở bản điện thoại"> <img src="docs/phone.png" width="260" alt="Blanche Radar trên điện thoại">

Cài như một app:

- **Android (Chrome):** bấm ⋮ → **Thêm vào màn hình chính**.
- **iPhone (Safari):** bấm nút **Chia sẻ** → **Thêm vào MH chính**.

App tự cập nhật, mất mạng vẫn xem được tin đã tải. Tin đã lưu và cài đặt chỉ nằm trên điện thoại của bạn. Link này mở được cả trên máy tính.

## Cài trên máy tính (hoặc chuyển sang máy khác)

### Windows

1. **[Tải file ZIP](https://github.com/nongducmanhbc/blanche-news-radar/archive/refs/heads/main.zip)**.
2. Chuột phải vào file vừa tải → **Extract All** (Giải nén tất cả).
3. Mở thư mục vừa giải nén, bấm đúp **`start.cmd`**. Nếu Windows hiện "Windows protected your PC", bấm **More info → Run anyway**.

Máy chưa có Node.js thì lần đầu `start.cmd` tự tải bản chính thức từ nodejs.org (khoảng 90 MB) vào thư mục `.node`, không cài gì vào Windows.

### macOS / Linux

Cài [Node.js](https://nodejs.org) bản 20 trở lên, tải và giải nén [file ZIP](https://github.com/nongducmanhbc/blanche-news-radar/archive/refs/heads/main.zip), mở Terminal trong thư mục đó rồi gõ `sh start.sh`.

### Sau khi mở

Trang tự mở ở http://127.0.0.1:4710. Lần đầu đợi khoảng 10 giây để radar quét xong.

**Mang thiết lập từ máy cũ sang:** chép file `config.local.json` (và thư mục `data/` nếu muốn giữ tin, ý tưởng) vào thư mục mới. Trong `config.local.json` có đường dẫn thư mục của máy cũ, máy mới khác thì sửa lại.

**Tắt:** đóng cửa sổ "Blanche Radar" dưới thanh tác vụ (Windows), hoặc nhấn Ctrl+C (macOS / Linux).

**Cập nhật:** tải bản mới rồi giải nén đè lên thư mục cũ. Tin đã quét (`data/`) và thiết lập riêng (`config.local.json`) vẫn còn. Nếu bạn đã sửa `sources.json` thì chép file đó ra trước.

Ai quen dùng Git: `git clone https://github.com/nongducmanhbc/blanche-news-radar.git`, rồi `npm start`.

## Dùng thế nào

1. **Chọn nhánh tin** ở hàng nút trên cùng:

   | Nhánh | Nguồn | Điểm cộng riêng |
   |---|---|---|
   | **Chiến sự** | báo Ukraina, châu Âu, quốc tế, Nga độc lập, Nga chính thức, Telegram quân đội hai bên | cả hai phe cùng đưa tin |
   | **Đông Á** | báo Nhật, Đài Loan, Hàn Quốc, quốc tế, Trung Quốc chính thức | tin nhắc tới Nhật Bản |
   | **Thế giới** | báo Nhật, Đức, Mỹ, Anh, Pháp, Trung Đông | tin hợp khán giả Nhật hoặc Đức |

2. **Xem các sự kiện**, xếp theo điểm từ 0 đến 100. Điểm cao khi có nhiều nguồn độc lập đưa tin, chủ đề dễ lên video, có số liệu cụ thể và tin còn mới. Bấm "Xem N tin" để đọc từng bài.
3. **Chọn sự kiện** muốn làm, rồi dùng khung bên phải:
   - **Lưu .md để kéo:** lưu các sự kiện thành file để đưa cho bất kỳ AI nào.
   - **Chép cho Claude:** chép bản tóm gọn kèm link vào bộ nhớ tạm, dán vào Claude, ChatGPT hay Gemini đều được.
   - **Nhờ ChatGPT lên ý tưởng** và **Gửi sang Claude:** cần cài thêm, xem bên dưới.

Điểm do máy chấm để lọc nhanh, không phải xác nhận tin đúng. Hãy đọc bài gốc và kiểm lại trước khi làm video.

### Nối với ChatGPT và Claude (không bắt buộc)

- **ChatGPT:** cần gói ChatGPT có Codex. Chạy `npm i -g @openai/codex`, rồi `codex login` một lần.
- **Claude:** cần VS Code có tiện ích Claude Code. Dùng trình soạn thảo khác thì đổi `editor.protocol` trong `config.local.json` (ví dụ `cursor`, `antigravity-ide`).

### Tự chạy cùng Windows (không bắt buộc)

Nhấn Win+R, gõ `shell:startup`, rồi tạo lối tắt tới `autostart.vbs` trong thư mục vừa mở. Radar sẽ chạy ẩn. Muốn tắt hẳn, mở Task Manager và tắt tiến trình Node.js.

## Chỉnh theo ý bạn

Tạo file `config.local.json` cạnh `config.json` và chỉ ghi những mục muốn đổi. Mẫu đầy đủ ở [config.example.json](config.example.json). Sửa xong thì tắt radar rồi mở lại.

| Mục | Ý nghĩa |
|---|---|
| `port` | cổng của trang (mặc định 4710) |
| `refreshMinutes` | bao nhiêu phút quét một lần (mặc định 20) |
| `keepDays` | giữ tin bao nhiêu ngày (mặc định 7) |
| `translateTo` | ngôn ngữ dịch tiêu đề (mặc định `vi`) |
| `browser` | trình duyệt và hồ sơ muốn mở; không ghi thì dùng trình duyệt mặc định |
| `channels` | tên, ngôn ngữ, khán giả, thư mục của hai kênh `jp` và `de` |
| `done` | nơi chứa video đã làm, để radar báo "giống video đã làm" |
| `angles` | góc kể của từng nhánh, đưa vào lời nhắc AI |
| `ideaRules`, `ideaFields` | quy tắc và mục thêm khi nhờ ChatGPT (nhánh Đông Á) |
| `slugHints` | gán tên thư mục video với chủ đề khi radar không tự nhận ra |

### Thêm nguồn tin

Mở `sources.json` và thêm một dòng:

```json
{"id": "ma_rieng", "name": "Tên báo", "type": "rss", "branch": "world", "side": "intl", "url": "https://…/rss"}
{"id": "ma_rieng", "name": "Tên kênh", "type": "telegram", "branch": "war", "side": "ua", "channel": "ten_kenh"}
```

- `branch`: `war`, `asia` hoặc `world`.
- `side`: phía của nguồn, gồm `ua`, `eu`, `intl`, `ru_indep`, `ru_off`, `jp`, `cn_off`, `tw`, `kr`, `us`, `de`.
- `"filter": true`: chỉ giữ tin có từ khóa của nhánh, dùng cho báo tổng hợp.
- `"gnews": true`: nguồn là một tìm kiếm Google News.

Từ khóa và trọng số chủ đề nằm trong `topics.mjs`. Công thức điểm nằm ở hàm `stories` trong `radar.mjs`.

### Dòng lệnh

```
node radar.mjs refresh                             quét một lượt cả ba nhánh
node radar.mjs digest --hours 24 --top 15          in bản tóm gọn nhánh Chiến sự
node radar.mjs digest --branch asia                nhánh Đông Á
node radar.mjs digest --branch world --channel de  nhánh Thế giới, tin hợp kênh Đức
```

### Dựng bản điện thoại của riêng bạn

1. Fork repo này, sửa `sources.json` theo ý bạn.
2. Vào **Settings → Pages**, chọn Source là **GitHub Actions**.
3. Vào tab **Actions**, bật workflow **app** rồi bấm **Run workflow**.

App của bạn nằm ở `https://<tên>.github.io/blanche-news-radar/`. Nhớ đổi `phoneApp` trong `config.json` và vẽ lại mã QR. GitHub tự tắt lịch quét nếu repo không có thay đổi nào trong 60 ngày; khi đó vào tab Actions bấm **Enable workflow**.

Thử trên máy: `npm run app`, kết quả nằm trong thư mục `dist/`.

## Dữ liệu và quyền riêng tư

- **Bản máy tính** chỉ chạy trên máy bạn (127.0.0.1). Mọi dữ liệu nằm trong thư mục `data/`, không gửi về cho tác giả.
- Radar kết nối ra ngoài để đọc các nguồn tin. Khi bạn bật "Dịch tiếng Việt", tiêu đề tin được gửi tới Google Translate. Khi bạn bấm "Nhờ ChatGPT", các sự kiện và tên video đã làm được gửi tới ChatGPT.
- **Bản điện thoại** là trang công khai trên GitHub Pages: chỉ có tiêu đề, link, tên báo và điểm. Không có đoạn tóm tắt của báo, không có thiết lập hay danh sách video của ai.
- Tin bài thuộc về các báo. Radar chỉ giữ tiêu đề, đoạn tóm tắt và link trên máy bạn. Hãy tôn trọng bản quyền và điều khoản của từng nguồn khi làm video.

## Gặp lỗi?

- **Không mở được trang:** hãy chắc là đã giải nén file ZIP trước khi bấm `start.cmd`. Trên macOS / Linux, gõ `node --version`, phải từ 20 trở lên.
- **Điện thoại báo "Quét … giờ trước" màu vàng:** lịch quét trên GitHub đang trễ, đợi lượt sau.
- **Cổng 4710 bị chiếm:** tạo `config.local.json` với nội dung `{ "port": 4720 }`.
- **Một vài nguồn báo đỏ:** có báo chặn đọc tự động theo từng lúc, các nguồn khác vẫn chạy.

Lỗi khác hoặc muốn góp ý: mở một [issue](https://github.com/nongducmanhbc/blanche-news-radar/issues). Pull request đều được hoan nghênh; chạy `npm test` trước khi gửi.

## Giấy phép

[MIT](LICENSE): dùng, sửa và chia sẻ tự do, kể cả cho mục đích thương mại.
