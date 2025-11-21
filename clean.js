// Script này sẽ xóa thư mục build nếu nó tồn tại và sau đó tạo lại thư mục build.
// Điều này đảm bảo rằng thư mục sẽ được làm sạch trước khi bắt đầu xây dựng.
const fs = require("fs");
const path = require("path");

const buildPath = path.join(__dirname, "build");

if (fs.existsSync(buildPath)) {
  fs.rmSync(buildPath, { recursive: true, force: true });
}

fs.mkdirSync(buildPath);
