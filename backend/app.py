# app.py
import os
import base64
import cv2
import json
from pathlib import Path
from datetime import datetime

import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from email.mime.text import MIMEText
import smtplib

from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError
from bson import ObjectId

from dotenv import load_dotenv
from google import genai


# =========================================================
# ========== CONFIG (GEMINI + MONGO + EMAIL) ==============
# =========================================================
load_dotenv()

# ---- GEMINI ----
# Khuyên dùng: để GEMINI_API_KEY trong .env
GEMINI_API_KEY = (os.getenv("GEMINI_API_KEY") or "").strip()
if not GEMINI_API_KEY:
    # Nếu bạn vẫn muốn hard-code, hãy set vào .env thay vì dán ở đây
    raise RuntimeError("Chưa cấu hình GEMINI_API_KEY. Hãy đặt GEMINI_API_KEY trong .env")
gemini_client = genai.Client(api_key=GEMINI_API_KEY)

# ---- MONGO ATLAS ----
# Khuyên dùng: để MONGO_URI trong .env
# Ví dụ .env:
# MONGO_URI=mongodb+srv://lnhat1938_db_user:<PASSWORD>@cluster0.0k1zdks.mongodb.net/?retryWrites=true&w=majority
MONGO_URI = (os.getenv("MONGO_URI") or "").strip()
if not MONGO_URI:
    raise RuntimeError("Chưa cấu hình MONGO_URI trong .env")

# 2 DB:
# - nhakhoadatabase: nơi booking đang tạo bản ghi đầy đủ (extra fields)
# - nhakhoa: nơi bạn muốn chèn bản ghi CHUẨN (ít field) vào collection lich_hens
DB_SRC_NAME = (os.getenv("DB_SRC_NAME") or "nhakhoadatabase").strip()
DB_DST_NAME = (os.getenv("DB_DST_NAME") or "nhakhoa").strip()

mongo_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=8000)

try:
    mongo_client.admin.command("ping")
    print("✅ MongoDB Atlas connected")
except Exception as e:
    print("❌ Mongo ping error:", e)

src_db = mongo_client[DB_SRC_NAME]
dst_db = mongo_client[DB_DST_NAME]

src_lich_hens = src_db["lich_hens"]   # nhakhoadatabase.lich_hens (FULL)
dst_lich_hens = dst_db["lich_hens"]   # nhakhoa.lich_hens (CHUẨN)

# Unique id_lich_hen ở nhakhoa để tránh trùng mã
try:
    dst_lich_hens.create_index("id_lich_hen", unique=True)
except Exception as e:
    print("Create index warning:", e)

# ---- GMAIL (gửi mail xác nhận) ----
GMAIL_USER = (os.getenv("GMAIL_USER") or "").strip()
GMAIL_APP_PASSWORD = (os.getenv("GMAIL_APP_PASSWORD") or "").strip()


def send_appointment_email(to_email, ap):
    """Gửi email xác nhận lịch hẹn cho khách."""
    if not (GMAIL_USER and GMAIL_APP_PASSWORD and to_email):
        print("Bỏ qua gửi email: thiếu cấu hình hoặc không có email khách.")
        return

    subject = "Xác nhận đặt lịch khám tại Nha Khoa Nhật"

    body = f"""Xin chào {ap.get("name") or "anh/chị"},

Cảm ơn anh/chị đã đặt lịch khám tại Nha Khoa Nhật.

Thông tin lịch hẹn:
- Mã lịch: {ap.get("id_lich_hen") or ""}
- Họ tên: {ap.get("name") or ""}
- Số điện thoại: {ap.get("phone") or ""}
- Email: {ap.get("email") or ""}
- Lý do khám/Dịch vụ: {ap.get("service") or ap.get("ly_do_kham") or ""}
- Chi nhánh: {ap.get("branch") or ""} - {ap.get("city") or ""}
- Ngày: {ap.get("date") or ""}
- Giờ: {ap.get("time") or ""}
- Trạng thái: {ap.get("trang_thai") or ""}

Nếu anh/chị cần thay đổi hoặc huỷ lịch, vui lòng liên hệ phòng khám.

Trân trọng,
Nha Khoa Nhật
"""

    msg = MIMEText(body, "plain", "utf-8")
    msg["Subject"] = subject
    msg["From"] = f"Nha Khoa Nhật <{GMAIL_USER}>"
    msg["To"] = to_email

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
        smtp.login(GMAIL_USER, GMAIL_APP_PASSWORD)
        smtp.send_message(msg)
        print("✅ Đã gửi email xác nhận tới", to_email)


# =========================================================
# ========== ADMIN CONFIG =================================
# =========================================================
ADMIN_EMAIL = "lnhat1938@gmail.com"
ADMIN_PASS = "minhnhat2002"


# =========================================================
# ========== FLASK APP ====================================
# =========================================================
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

BASE_DIR = Path(__file__).resolve().parent
USERS_PATH = BASE_DIR / "users.json"
FACES_DIR = BASE_DIR / "faces"
CASCADE_PATH = BASE_DIR / "haarcascade_frontalface_default.xml"

# file lưu local cho services/prices/news (giữ nguyên)
SERVICES_PATH = BASE_DIR / "services.json"
PRICES_PATH = BASE_DIR / "prices.json"
NEWS_PATH = BASE_DIR / "news.json"

FACES_DIR.mkdir(exist_ok=True)

if not USERS_PATH.exists():
    USERS_PATH.write_text("[]", encoding="utf-8")
if not SERVICES_PATH.exists():
    SERVICES_PATH.write_text("[]", encoding="utf-8")
if not PRICES_PATH.exists():
    PRICES_PATH.write_text("[]", encoding="utf-8")
if not NEWS_PATH.exists():
    NEWS_PATH.write_text("[]", encoding="utf-8")

face_cascade = cv2.CascadeClassifier(str(CASCADE_PATH))


# =========================================================
# =================  COMMON HELPERS  ======================
# =========================================================
def load_json(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return []

def save_json(path: Path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

def next_id(items):
    if not items:
        return 1
    return max(int(x.get("id", 0) or 0) for x in items) + 1

def to_json_safe(value):
    """Convert ObjectId/datetime -> JSON-safe."""
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, datetime):
        return value.isoformat()
    return value

def mongo_doc_to_dict(doc: dict):
    if not doc:
        return doc
    out = {}
    for k, v in doc.items():
        out[k] = to_json_safe(v)
    return out

def city_id_to_name(city_id: str):
    mapping = {"hcm": "Hồ Chí Minh", "hn": "Hà Nội", "dn": "Đà Nẵng"}
    return mapping.get((city_id or "").strip().lower(), city_id or "")

def build_thoi_gian_hen(date_str: str, time_str: str):
    """
    Trả về string ISO kiểu: YYYY-MM-DDTHH:MM:SS
    Ví dụ: 2025-12-24T10:30:00
    """
    date_str = (date_str or "").strip()
    time_str = (time_str or "").strip()
    if not date_str:
        return ""
    if not time_str:
        return f"{date_str}T00:00:00"
    if len(time_str) == 5:  # HH:MM
        return f"{date_str}T{time_str}:00"
    # nếu time đã có :ss
    if "T" in time_str:
        return time_str
    return f"{date_str}T{time_str}"

def next_so_thu_tu(col):
    last = col.find_one({}, sort=[("so_thu_tu", -1)], projection={"so_thu_tu": 1})
    last_num = int(last.get("so_thu_tu", 0)) if last and last.get("so_thu_tu") is not None else 0
    return last_num + 1

FIELDS_DST = [
    "id_lich_hen",
    "id_benh_nhan",
    "id_bac_si",
    "thoi_gian_hen",
    "ly_do_kham",
    "trang_thai",
    "so_thu_tu",
    "__v",
    "createdAt",
    "updatedAt",
]

def pick_fields_for_nhakhoa(src_doc: dict) -> dict:
    """Chỉ lấy field chuẩn để chèn sang nhakhoa.lich_hens."""
    out = {}
    for k in FIELDS_DST:
        if k in src_doc:
            out[k] = src_doc[k]
    out.setdefault("__v", 0)
    out.setdefault("createdAt", datetime.utcnow())
    out.setdefault("updatedAt", datetime.utcnow())
    return out

def mirror_to_nhakhoa(src_doc: dict) -> dict:
    """
    Chèn (insert) bản chuẩn từ nhakhoadatabase.lich_hens -> nhakhoa.lich_hens
    Nếu trùng id_lich_hen thì tự tạo LH mới.
    """
    doc = pick_fields_for_nhakhoa(src_doc)

    # đảm bảo có so_thu_tu & id_lich_hen hợp lệ
    if not doc.get("so_thu_tu"):
        doc["so_thu_tu"] = next_so_thu_tu(dst_lich_hens)
    if not doc.get("id_lich_hen"):
        doc["id_lich_hen"] = f'LH{int(doc["so_thu_tu"]):03d}'

    # thử insert; nếu trùng thì tăng mã
    for _ in range(20):
        try:
            dst_lich_hens.insert_one(doc)
            return doc
        except DuplicateKeyError:
            stt = next_so_thu_tu(dst_lich_hens)
            doc["so_thu_tu"] = stt
            doc["id_lich_hen"] = f"LH{stt:03d}"

    raise RuntimeError("Không thể tạo id_lich_hen mới (trùng quá nhiều).")


# =========================================================
# ===============   HELPERS USER / FACE  ==================
# =========================================================
def load_users():
    return load_json(USERS_PATH)

def save_users(users):
    save_json(USERS_PATH, users)

def find_user(email):
    email = (email or "").strip().lower()
    for u in load_users():
        if u.get("email", "").lower() == email:
            return u
    return None

def upsert_user(email, name="", phone=""):
    email = (email or "").strip().lower()
    users = load_users()
    for u in users:
        if u.get("email", "").lower() == email:
            if name:
                u["name"] = name
            if phone:
                u["phone"] = phone
            save_users(users)
            return u

    new_u = {
        "email": email,
        "name": name or email.split("@")[0],
        "phone": phone,
        "face_path": None
    }
    users.append(new_u)
    save_users(users)
    return new_u

def decode_base64_image(data_url: str):
    if not data_url:
        return None
    if "," in data_url:
        data_url = data_url.split(",", 1)[1]
    try:
        img_data = base64.b64decode(data_url)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img
    except Exception:
        return None

def detect_face(img):
    """Trả về (face_gray_200x200, (x,y,w,h)) nếu tìm thấy."""
    if img is None:
        return None, None
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, 1.2, 5)
    if len(faces) == 0:
        return None, None
    x, y, w, h = sorted(faces, key=lambda b: b[2] * b[3], reverse=True)[0]
    face = gray[y:y + h, x:x + w]
    face = cv2.resize(face, (200, 200))
    return face, (int(x), int(y), int(w), int(h))

def encode_image_with_box(img, box):
    x, y, w, h = box
    out = img.copy()
    cv2.rectangle(out, (x, y), (x + w, y + h), (0, 255, 0), 2)
    ok, buf = cv2.imencode(".jpg", out)
    if not ok:
        return None
    b64 = base64.b64encode(buf).decode("utf-8")
    return "data:image/jpeg;base64," + b64

def face_distance(f1, f2):
    diff = cv2.absdiff(f1, f2)
    return float(diff.mean())


# =========================================================
# ==================  API AUTH ADMIN  =====================
# =========================================================
@app.route("/api/auth/login", methods=["POST"])
def api_auth_login():
    data = request.get_json() or {}
    email = (data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()

    if email == ADMIN_EMAIL.lower() and password == ADMIN_PASS:
        return jsonify(ok=True, role="admin", name="Quản trị viên", email=ADMIN_EMAIL)

    return jsonify(ok=False, message="Sai tài khoản hoặc mật khẩu admin."), 401


# =========================================================
# ============  API FACE: LƯU KHUÔN MẶT  ==================
# =========================================================
@app.route("/api/face/capture", methods=["POST"])
def api_face_capture():
    data = request.get_json() or {}
    email = (data.get("email") or "").strip().lower()
    name = (data.get("name") or "").strip()
    phone = (data.get("phone") or "").strip()
    img_b64 = data.get("image")

    if not email or not img_b64:
        return jsonify(ok=False, message="Thiếu email hoặc ảnh gửi lên."), 400

    img = decode_base64_image(img_b64)
    if img is None:
        return jsonify(ok=False, message="Không đọc được ảnh."), 400

    face, box = detect_face(img)
    if face is None:
        return jsonify(ok=False, message="Không tìm thấy khuôn mặt. Vui lòng đưa mặt lại gần / đủ sáng."), 400

    user = upsert_user(email, name, phone)
    face_path = FACES_DIR / f"{email.replace('@', '_at_')}.jpg"
    cv2.imwrite(str(face_path), face)
    user["face_path"] = str(face_path.name)

    users = load_users()
    for u in users:
        if u.get("email", "").lower() == email:
            u["face_path"] = user["face_path"]
    save_users(users)

    preview = encode_image_with_box(img, box)

    return jsonify(
        ok=True,
        message="Đã lưu khuôn mặt.",
        faces=[{"x": box[0], "y": box[1], "w": box[2], "h": box[3]}],
        preview=preview,
        name=user.get("name", "")
    )


# =========================================================
# =======  API FACE: LOGIN BẰNG KHUÔN MẶT  ===============
# =========================================================
@app.route("/api/face/login", methods=["POST"])
def api_face_login():
    data = request.get_json() or {}
    email = (data.get("email") or "").strip().lower()
    img_b64 = data.get("image")

    if not email or not img_b64:
        return jsonify(ok=False, message="Thiếu email hoặc ảnh gửi lên."), 400

    user = find_user(email)
    if not user or not user.get("face_path"):
        return jsonify(ok=False, message="Tài khoản chưa lưu khuôn mặt. Vui lòng đăng ký / chụp khuôn mặt trước."), 400

    img = decode_base64_image(img_b64)
    if img is None:
        return jsonify(ok=False, message="Không đọc được ảnh."), 400

    face_now, box = detect_face(img)
    if face_now is None:
        return jsonify(ok=False, message="Không tìm thấy khuôn mặt trong ảnh vừa chụp."), 400

    saved_path = FACES_DIR / user["face_path"]
    if not saved_path.exists():
        return jsonify(ok=False, message="Không tìm thấy file khuôn mặt đã lưu trên server."), 400

    saved_img = cv2.imread(str(saved_path), cv2.IMREAD_GRAYSCALE)
    if saved_img is None:
        return jsonify(ok=False, message="Không đọc được khuôn mặt đã lưu."), 400

    saved_resized = cv2.resize(saved_img, (200, 200))

    dist = face_distance(saved_resized, face_now)
    matched = dist < 25.0

    preview = encode_image_with_box(img, box)

    if not matched:
        return jsonify(
            ok=False,
            matched=False,
            distance=dist,
            preview=preview,
            faces=[{"x": box[0], "y": box[1], "w": box[2], "h": box[3]}],
            message="Khuôn mặt không khớp với khuôn mặt đã lưu. Vui lòng thử lại."
        ), 400

    return jsonify(
        ok=True,
        matched=True,
        distance=dist,
        preview=preview,
        faces=[{"x": box[0], "y": box[1], "w": box[2], "h": box[3]}],
        name=user.get("name", "")
    )


# =========================================================
# ==============  API CHATBOT GEMINI  =====================
# =========================================================
@app.route("/api/chat", methods=["POST"])
def api_chat():
    data = request.get_json() or {}
    message = (data.get("message") or "").strip()

    if not message:
        return jsonify(ok=False, message="Vui lòng nhập nội dung câu hỏi."), 400

    system_prompt = """
Bạn là trợ lý ảo của phòng khám NHA KHOA NHẬT.

Nguyên tắc:
- Chỉ trả lời các câu hỏi liên quan đến nha khoa, răng miệng, dịch vụ điều trị, chăm sóc sau điều trị,
  quy trình đặt lịch, chi nhánh, giờ làm việc, trải nghiệm khách hàng...
- Nếu người dùng hỏi những chủ đề không liên quan, hãy lịch sự xin phép KHÔNG trả lời.
- Trả lời bằng tiếng Việt, giọng thân thiện, dễ hiểu.
- Không bịa đặt thông tin nhạy cảm. Nếu không chắc, hãy nói "em không chắc" và gợi ý khách liên hệ trực tiếp phòng khám.
"""

    prompt = f"{system_prompt}\n\nKhách hỏi: {message}"

    try:
        gemini_response = gemini_client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )
        reply_text = gemini_response.text or "Hiện tại em chưa trả lời được, anh/chị có thể thử lại sau ạ."
    except Exception as e:
        print("Gemini error:", e)
        return jsonify(ok=False, message="Chatbot đang gặp sự cố, vui lòng thử lại sau ít phút."), 500

    return jsonify(ok=True, reply=reply_text)


# =========================================================
# ================  API LỊCH HẸN (CRUD Mongo)  ============
#    Front đang gọi /api/appointments -> map sang lich_hens
#    Quy ước:
#      - SRC: nhakhoadatabase.lich_hens (FULL)
#      - DST: nhakhoa.lich_hens (CHUẨN)
# =========================================================
def lichhen_to_front(doc: dict):
    """Trả về format dễ render (dùng so_thu_tu làm id numeric)."""
    d = mongo_doc_to_dict(doc)

    # id numeric cho admin.js (dùng so_thu_tu)
    d["id"] = int(d.get("so_thu_tu") or 0)

    # nếu có city dạng mã thì convert cho đẹp
    d["city"] = city_id_to_name(d.get("city") or "")

    # fallback: nếu không có service/date/time thì lấy từ field chuẩn
    if not d.get("service"):
        d["service"] = d.get("ly_do_kham") or ""

    if (not d.get("date")) or (not d.get("time")):
        tg = d.get("thoi_gian_hen") or ""
        if isinstance(tg, str) and "T" in tg:
            parts = tg.split("T", 1)
            d["date"] = d.get("date") or parts[0]
            t = parts[1].replace("Z", "")
            d["time"] = d.get("time") or t[:5]

    return d


@app.route("/api/appointments", methods=["GET"])
def api_get_appointments():
    """
    Admin/Front đọc từ NHÀKHOA (DST) để đúng chuẩn bạn đang seed.
    """
    try:
        docs = list(dst_lich_hens.find({}).sort("so_thu_tu", 1))
        items = [lichhen_to_front(x) for x in docs]
        return jsonify(ok=True, items=items)
    except Exception as e:
        print("Mongo get error:", e)
        return jsonify(ok=False, message="Lỗi tải lịch hẹn từ MongoDB."), 500


@app.route("/api/appointments", methods=["POST"])
def api_create_appointment():
    """
    Khi booking.js POST lên:
      1) Tạo bản ghi FULL vào nhakhoadatabase.lich_hens
      2) Chèn bản ghi CHUẨN (chỉ field cần) vào nhakhoa.lich_hens
    """
    data = request.get_json() or {}

    try:
        # Sinh số thứ tự theo DST để không đụng dữ liệu seed trong nhakhoa
        so_thu_tu = next_so_thu_tu(dst_lich_hens)
        id_lich_hen = f"LH{so_thu_tu:03d}"

        date = (data.get("date") or "").strip()
        time = (data.get("time") or "").strip()
        thoi_gian_hen = data.get("thoi_gian_hen") or build_thoi_gian_hen(date, time)

        now = datetime.utcnow()

        # 1) FULL (SRC)
        src_doc = {
            "id_lich_hen": id_lich_hen,
            "id_benh_nhan": data.get("id_benh_nhan") or "BN000",
            "id_bac_si": data.get("id_bac_si") or "NV000",
            "thoi_gian_hen": thoi_gian_hen,
            "ly_do_kham": data.get("ly_do_kham") or data.get("service") or "",
            "trang_thai": data.get("trang_thai") or "ChoXacNhan",
            "so_thu_tu": so_thu_tu,
            "__v": 0,
            "createdAt": now,
            "updatedAt": now,

            # extra fields (booking)
            "name": data.get("name") or "",
            "email": data.get("email") or "",
            "phone": data.get("phone") or "",
            "service": data.get("service") or "",
            "format": data.get("format") or "",
            "branch": data.get("branch") or "",
            "city": data.get("city") or "",
            "date": date,
            "time": time,
            "doctor": data.get("doctor") or "",
            "fee": data.get("fee") or 0,
            "created_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        }

        ins_src = src_lich_hens.insert_one(src_doc)
        saved_src = src_lich_hens.find_one({"_id": ins_src.inserted_id})

        # 2) CHUẨN (DST) – chỉ field cần
        saved_dst = mirror_to_nhakhoa(saved_src)

        # gửi email (nếu có email)
        try:
            to_email = (src_doc.get("email") or "").strip()
            if to_email:
                send_appointment_email(to_email, src_doc)
        except Exception as e:
            print("Send email error:", e)

        return jsonify(ok=True, item=lichhen_to_front(saved_dst)), 201

    except Exception as e:
        print("Create appointment error:", e)
        return jsonify(ok=False, message="Lỗi lưu lịch hẹn lên MongoDB."), 500


@app.route("/api/appointments/<int:app_id>", methods=["PUT", "PATCH"])
def api_update_appointment(app_id):
    """
    Update theo so_thu_tu ở DST (nhakhoa).
    Sau đó sync sang SRC theo id_lich_hen.
    """
    data = request.get_json() or {}

    update_fields = {}
    for field in [
        # field extra (nếu có)
        "name", "email", "phone", "service", "format",
        "branch", "city", "date", "time", "doctor", "fee",
        # field chuẩn
        "ly_do_kham", "trang_thai", "id_benh_nhan", "id_bac_si", "thoi_gian_hen"
    ]:
        if field in data:
            update_fields[field] = data[field]

    if "date" in update_fields or "time" in update_fields:
        date = update_fields.get("date")
        time = update_fields.get("time")
        old = dst_lich_hens.find_one({"so_thu_tu": app_id}, projection={"date": 1, "time": 1, "thoi_gian_hen": 1})
        date_final = (date if date is not None else (old.get("date") if old else "")) or ""
        time_final = (time if time is not None else (old.get("time") if old else "")) or ""
        update_fields["thoi_gian_hen"] = build_thoi_gian_hen(date_final, time_final)

    if not update_fields:
        return jsonify(ok=False, message="Không có dữ liệu để cập nhật."), 400

    update_fields["updatedAt"] = datetime.utcnow()

    try:
        r = dst_lich_hens.update_one({"so_thu_tu": app_id}, {"$set": update_fields})
        if r.matched_count == 0:
            return jsonify(ok=False, message="Không tìm thấy lịch hẹn."), 404

        dst_doc = dst_lich_hens.find_one({"so_thu_tu": app_id})
        # sync sang SRC theo id_lich_hen
        if dst_doc and dst_doc.get("id_lich_hen"):
            try:
                src_lich_hens.update_one(
                    {"id_lich_hen": dst_doc["id_lich_hen"]},
                    {"$set": update_fields}
                )
            except Exception as e:
                print("Sync update SRC warning:", e)

        return jsonify(ok=True, item=lichhen_to_front(dst_doc))

    except Exception as e:
        print("Mongo update error:", e)
        return jsonify(ok=False, message="Lỗi cập nhật lịch hẹn."), 500


@app.route("/api/appointments/<int:app_id>", methods=["DELETE"])
def api_delete_appointment(app_id):
    """
    Delete theo so_thu_tu ở DST.
    Sau đó delete SRC theo id_lich_hen.
    """
    try:
        dst_doc = dst_lich_hens.find_one({"so_thu_tu": app_id}, projection={"id_lich_hen": 1})
        r = dst_lich_hens.delete_one({"so_thu_tu": app_id})
        if r.deleted_count == 0:
            return jsonify(ok=False, message="Không tìm thấy lịch hẹn."), 404

        if dst_doc and dst_doc.get("id_lich_hen"):
            try:
                src_lich_hens.delete_one({"id_lich_hen": dst_doc["id_lich_hen"]})
            except Exception as e:
                print("Sync delete SRC warning:", e)

        return jsonify(ok=True)

    except Exception as e:
        print("Mongo delete error:", e)
        return jsonify(ok=False, message="Lỗi xoá lịch hẹn."), 500


# (tuỳ chọn) alias đúng tên collection
@app.route("/api/lich_hens", methods=["GET"])
def api_get_lich_hens_alias():
    return api_get_appointments()

@app.route("/api/lich_hens", methods=["POST"])
def api_create_lich_hen_alias():
    return api_create_appointment()


# (tuỳ chọn) đồng bộ lại toàn bộ dữ liệu đã lỡ ghi ở SRC sang DST
@app.route("/api/admin/sync-lich-hens", methods=["POST"])
def api_sync_lich_hens():
    inserted = 0
    skipped = 0
    try:
        for doc in src_lich_hens.find({}).sort("createdAt", 1):
            try:
                mirror_to_nhakhoa(doc)
                inserted += 1
            except Exception:
                skipped += 1
        return jsonify(ok=True, inserted=inserted, skipped=skipped)
    except Exception as e:
        print("Sync error:", e)
        return jsonify(ok=False, message="Lỗi đồng bộ."), 500


# =========================================================
# ================  API DỊCH VỤ (SERVICES)  ===============
# =========================================================
def load_services():
    return load_json(SERVICES_PATH)

def save_services(items):
    save_json(SERVICES_PATH, items)

@app.route("/api/services", methods=["GET"])
def api_get_services():
    items = load_services()
    return jsonify(ok=True, items=items)

@app.route("/api/services", methods=["POST"])
def api_create_service():
    data = request.get_json() or {}
    items = load_services()
    new_id = next_id(items)

    svc = {
        "id": new_id,
        "name": data.get("name") or "",
        "category": data.get("category") or "",
        "short_desc": data.get("short_desc") or "",
        "base_price": data.get("base_price") or 0,
        "unit": data.get("unit") or "",
        "tag": data.get("tag") or "",
        "active": bool(data.get("active", True)),
        "order": data.get("order") or new_id,
    }

    items.append(svc)
    save_services(items)
    return jsonify(ok=True, item=svc), 201

@app.route("/api/services/<int:svc_id>", methods=["PUT", "PATCH"])
def api_update_service(svc_id):
    data = request.get_json() or {}
    items = load_services()

    for svc in items:
        if int(svc.get("id", 0) or 0) == svc_id:
            for field in ["name","category","short_desc","base_price","unit","tag","active","order"]:
                if field in data:
                    svc[field] = data[field]
            save_services(items)
            return jsonify(ok=True, item=svc)

    return jsonify(ok=False, message="Không tìm thấy dịch vụ."), 404

@app.route("/api/services/<int:svc_id>", methods=["DELETE"])
def api_delete_service(svc_id):
    items = load_services()
    new_items = [svc for svc in items if int(svc.get("id", 0) or 0) != svc_id]

    if len(new_items) == len(items):
        return jsonify(ok=False, message="Không tìm thấy dịch vụ."), 404

    save_services(new_items)
    return jsonify(ok=True)


# =========================================================
# ===============  API BẢNG GIÁ (PRICES)  =================
# =========================================================
def load_prices():
    return load_json(PRICES_PATH)

def save_prices(items):
    save_json(PRICES_PATH, items)

@app.route("/api/prices", methods=["GET"])
def api_get_prices():
    items = load_prices()
    return jsonify(ok=True, items=items)

@app.route("/api/prices", methods=["POST"])
def api_create_price():
    data = request.get_json() or {}
    items = load_prices()
    new_id = next_id(items)

    row = {
        "id": new_id,
        "group": data.get("group") or "",
        "service_name": data.get("service_name") or "",
        "price_min": data.get("price_min") or 0,
        "price_max": data.get("price_max") or 0,
        "note": data.get("note") or "",
        "order": data.get("order") or new_id,
    }
    items.append(row)
    save_prices(items)
    return jsonify(ok=True, item=row), 201

@app.route("/api/prices/<int:row_id>", methods=["PUT", "PATCH"])
def api_update_price(row_id):
    data = request.get_json() or {}
    items = load_prices()

    for row in items:
        if int(row.get("id", 0) or 0) == row_id:
            for field in ["group","service_name","price_min","price_max","note","order"]:
                if field in data:
                    row[field] = data[field]
            save_prices(items)
            return jsonify(ok=True, item=row)

    return jsonify(ok=False, message="Không tìm thấy dòng bảng giá."), 404

@app.route("/api/prices/<int:row_id>", methods=["DELETE"])
def api_delete_price(row_id):
    items = load_prices()
    new_items = [row for row in items if int(row.get("id", 0) or 0) != row_id]

    if len(new_items) == len(items):
        return jsonify(ok=False, message="Không tìm thấy dòng bảng giá."), 404

    save_prices(new_items)
    return jsonify(ok=True)


# =========================================================
# ==================  API TIN TỨC (NEWS)  =================
# =========================================================
def load_news():
    return load_json(NEWS_PATH)

def save_news(items):
    save_json(NEWS_PATH, items)

@app.route("/api/news", methods=["GET"])
def api_get_news():
    items = load_news()
    return jsonify(ok=True, items=items)

@app.route("/api/news", methods=["POST"])
def api_create_news():
    data = request.get_json() or {}
    items = load_news()
    new_id = next_id(items)

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M")

    item = {
        "id": new_id,
        "title": data.get("title") or "",
        "summary": data.get("summary") or "",
        "content": data.get("content") or "",
        "image_url": data.get("image_url") or "",
        "created_at": now_str,
    }
    items.append(item)
    save_news(items)
    return jsonify(ok=True, item=item), 201

@app.route("/api/news/<int:news_id>", methods=["PUT", "PATCH"])
def api_update_news(news_id):
    data = request.get_json() or {}
    items = load_news()

    for item in items:
        if int(item.get("id", 0) or 0) == news_id:
            for field in ["title","summary","content","image_url"]:
                if field in data:
                    item[field] = data[field]
            save_news(items)
            return jsonify(ok=True, item=item)

    return jsonify(ok=False, message="Không tìm thấy tin tức."), 404

@app.route("/api/news/<int:news_id>", methods=["DELETE"])
def api_delete_news(news_id):
    items = load_news()
    new_items = [item for item in items if int(item.get("id", 0) or 0) != news_id]

    if len(new_items) == len(items):
        return jsonify(ok=False, message="Không tìm thấy tin tức."), 404

    save_news(new_items)
    return jsonify(ok=True)


@app.route("/")
def home():
    return "API Nha khoa đang chạy!"


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
