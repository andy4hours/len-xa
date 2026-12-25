# Lên Xà

PWA tự tập calisthenics: giáo án theo ngày, hoạt hình tư thế, camera đếm rep và chấm form, chuỗi ngày tập, XP, chuỗi 12 boss, dời lịch và tập bù, thưởng phạt theo tuần.

Màu: ngoài đen, trắng, xám chỉ có cam (rủ tập, đang tập) và lục (đã xong). Sửa ở đầu `styles.css`.

- Chạy thử: `npm start` rồi mở http://localhost:5173
- Kiểm thử: `npm test`
- Đưa lên mạng: đây là web tĩnh, tải nguyên thư mục lên host nào có **HTTPS** (camera bắt buộc HTTPS). Không cần build.
- Sửa app xong thì tăng số `APP` trong `sw.js`, nếu không điện thoại vẫn dùng bản cũ.

| Tệp | Việc |
|---|---|
| `js/exercises.js` | Bài tập: tư thế, nhóm cơ, dụng cụ, ngưỡng góc để chấm |
| `js/program.js` | Lịch tuần, thang lên bậc, luật tăng tải |
| `js/coach.js` | Đếm rep, bắt lỗi form, tính điểm |
| `js/rig.js` | Khung xương 2D của từng tư thế |
| `js/body3d.js`, `js/muscles.js` | Người mẫu 3D và vị trí các bó cơ được tô |
| `tools/build_body.py` | Tạo lại `assets/body.bin` từ lưới MakeHuman |
| `js/bosses.js` | Tên, máu, kích thước và hình từng boss |
| `js/game.js` | Chuỗi, XP, boss, dời lịch, thưởng phạt (`RULE`, `ledger`), nhiệm vụ, huy hiệu |
| `js/pose3.js` | Dựng tư thế 3D từ khung xương 2D: tay nắm xà, giới hạn khớp |
| `tools/sheet.html`, `tools/collide.mjs` | Xem hàng loạt tư thế và dò chỗ người xuyên vào nhau |

Bên thứ ba: lưới cơ thể MakeHuman (CC0), MediaPipe Tasks Vision (Apache-2.0, `vendor/mp/LICENSE`), font Be Vietnam Pro và Barlow Condensed (OFL, `fonts/OFL.txt`).
