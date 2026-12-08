# ملاحظات للباك اند: تذاكر الدعم (Support Tickets)

صفحة "تذاكر الدعم" في لوحة الأدمن مربوطة على endpoints الـ `Tickets` الموجودة في `/api-docs`.

الملاحظات دي طلعت وإحنا بنجرب الـ API بنفسه، ومرتبة حسب الأولوية.

---

## 🔴 مهم

### 0. صلاحيات المشرف (moderator) على التذاكر: الأهم
**المطلوب من ناحية المنتج:** المشرف يشوف ويرد على التذاكر المسندة له **بس**، والأدمن بس هو اللي يعيّن.

**الوضع الحالي في `GET /system/roles`:** دور `moderator` عنده نفس صلاحيات الأدمن بالظبط في التذاكر، ومنهم:
- `TICKETS_READ_ALL`
- `TICKETS_ASSIGN`
- `TICKETS_UPDATE`
- `SUPPORT_MANAGE`

يعني من خلال الـ API، المشرف يقدر يقرا كل التذاكر ويعيّن أي تذكرة على أي حد.

**اللي عملناه في الفرونت:** صفحة "تذاكر الدعم" عند المشرف بتجيب `GET /tickets?assignedStaffId=<id بتاعه>`. فلتر المسؤول متشال، والتعيين متقفل، وأي تذكرة مش مسندة له بتظهر "غير مسندة إليك" لو فتحها من لينك.

بس ده **حماية في الواجهة بس**. أي حد معاه توكن مشرف يقدر يستدعي الـ API مباشرة ويشوف كل حاجة.

**المطلوب في الباك اند:**
1. نشيل من دور `moderator` الصلاحيات دي:
   - `TICKETS_READ_ALL`
   - `TICKETS_ASSIGN`
   - `SUPPORT_MANAGE` (لو كانت بتدّي صلاحيات إدارة)
2. لما المشرف يطلب `GET /tickets`، يرجعله بس التذاكر اللي `assignedStaffId` بتاعها هو، من غير ما يعتمد على الفلتر اللي جاي من الفرونت.
3. الـ endpoints دي ترجّع `403` لو التذكرة مش مسندة للمشرف:
   - `GET /tickets/{id}`
   - `GET /tickets/{id}/messages`
   - `POST /tickets/{id}/send-message`
   - `PATCH /tickets/{id}/status`
   - `POST /tickets/{id}/close`
   - `POST /tickets/{id}/reopen`
4. `PATCH /tickets/{id}/assign` يبقى للأدمن بس.
5. لو ينفع: لما الأدمن يعيّن تذكرة على مشرف، المشرف يجيله notification.

### 1. الـ `sort` في `GET /tickets` بيرجّع خطأ دايماً
كل القيم اللي جربناها رجّعت `400 "Invalid database query"`:

- `newest`
- `oldest`
- `lastMessage`
- `priority`

السواجر مش موضح القيم المسموحة. الفرونت حالياً مش بيبعت `sort` خالص، والترتيب بيرجع بالترتيب الافتراضي من السيرفر.

**المطلوب:** نصلّح الـ sort ونوثّق القيم المسموحة. مقترح: `newest`, `oldest`, `last_activity`, `priority`.

### 2. مش عارفين نبعت مرفقات من الأدمن
- فيه رسائل عليها `attachments` (زي `problem-report.pdf`)، يعني الرفع شغال عند اليوزر.
- بس `POST /tickets/{ticketId}/send-message` في السواجر بياخد `application/json` بحقل `message` بس.

**المطلوب:** الـ endpoint يقبل `multipart/form-data` فيه `message` و `attachments[]`، والطريقة توضّح في السواجر.

### 3. مفيش طريقة نغيّر أولوية التذكرة
`priority` بتتحدد وقت الإنشاء بس، والأدمن مش قادر يرفعها أو ينزلها.

**المطلوب:** يا `PATCH /tickets/{ticketId}/priority` بـ body `{ priority }`، يا `PATCH /tickets/{ticketId}/status` يقبل `priority` كمان.

---

## 🟠 محتاج توضيح

### 4. مين اللي ينفع يتعين على التذكرة (`assign`)؟
- الحقل اسمه `moderatorUserId`، والفرونت بيبعت فيه `user.id` بتاع المشرف (مش `id` بتاع جدول المشرفين).
- بس فيه تذكرة متعينة على `Admin User` اللي هو أدمن مش مشرف.

**أسئلة:**
- هل ينفع نعيّن أدمن؟ ولو ينفع، فيه endpoint يرجّع قايمة كل الـ staff اللي ينفع يتعينوا (أدمنز ومشرفين)؟
- حالياً الفرونت بيجيب القايمة من `GET /moderator`، والمسؤول الحالي بيظهر حتى لو مش مشرف.
- هل `moderatorUserId: null` بيلغي التعيين؟ الفرونت بيعتمد على كده.

### 5. فلتر "غير مُسندة"
مفيش طريقة نجيب التذاكر اللي ملهاش مسؤول. لو بعتنا `assignedStaffId` فاضي بيتجاهله.

**المقترح:** `assignedStaffId=none` أو `unassigned=true`.

### 6. `GET /tickets/{ticketId}/messages`
- الـ query params فيها `id` و `createdAt` و `limit`. شكلها cursor pagination، بس مش واضح هي بترجّع الأقدم ولا الأحدث من الـ cursor.
- الفرونت حالياً بيقرأ الرسائل من `supportMessages` جوه `GET /tickets/{ticketId}`، لأنها بترجع المحادثة كاملة.
- **سؤال:** هل `supportMessages` ليها حد أقصى؟ لو التذكرة فيها رسائل كتير، محتاجين نعرف نستخدم الـ cursor إزاي.

### 7. إحصائيات التذاكر
عشان نعرض عدد التذاكر في كل حالة، الفرونت بيبعت 5 requests (`limit=1` لكل حالة) وبياخد `totalItems`.

**المقترح:** `GET /tickets/stats` يرجّع `{ open, in_progress, resolved, closed, unassigned, total }`.

### 8. `status` و `close` و `reopen`
فيه طريقتين نوصل بيهم لنفس النتيجة:

- `PATCH /tickets/{id}/status` بـ `closed`
- `POST /tickets/{id}/close`

**سؤال:** هل فيه فرق بينهم، زي إشعار لليوزر أو تسجيل `closedAt`؟ الفرونت بيستخدم `close` و `reopen` في الأزرار، و `status` في القايمة المنسدلة.

---

## 🟡 عدم اتساق

### 9. شكل الـ response
- في `GET /tickets` البيانات جوه `data.data`، يعني `data` جوه `data`.
- باقي الـ endpoints بتستخدم اسم واضح:
  - `data.courses` في الكورسات
  - `data.orders` في الطلبات
  - `data.items` في المشرفين
- **المقترح:** `data.tickets`.

### 10. endpoints مكررة
- `POST /tickets` و `POST /tickets/create` بنفس الـ body بالظبط.
- كمان `/teacher/tickets/*` بتكرر `/tickets/*`.

**المطلوب:** نعرف أنهي المعتمد.

### 11. الـ enums بحروف صغيرة
- التذاكر بتستخدم `open` و `in_progress` و `low`.
- الكورسات بتستخدم `PUBLISHED` و `PENDING`.

**المقترح:** شكل واحد في كل الـ API. ده نفس ملاحظة رقم 7 في [backend-notes-courses.md](backend-notes-courses.md).
