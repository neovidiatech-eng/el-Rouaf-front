# ملاحظات للباك اند — الكورسات (LMS)

اتربطت لوحة الأدمن على الـ endpoints دي من `/api-docs`:

- `Courses - Dashboard`
- `Courses - Dashboard Quizzes`
- `Course-orders`
- `Categories`

الملاحظات تحت طلعت أثناء الربط وأثناء تجربة الـ API نفسه. مرتبة حسب الأولوية.

---

## 🔴 مهم: ناقص ومحتاجينه في الفرونت

### 1. رفع ملفات الدروس
- `POST /courses/sections/{sectionId}/lessons` و `PATCH /courses/lessons/{lessonId}` بياخدوا `contentUrl` (نص) بس.
- مفيش طريقة نرفع بيها فيديو أو PDF للدرس، فحالياً الأدمن لازم يحط لينك خارجي (YouTube أو Drive).
- **المطلوب:** يقبلوا `multipart/form-data` بحقل `file`، أو endpoint رفع عام (`POST /uploads`) يرجّع URL.

### 2. تعديل أسئلة الكويز بعد إنشائه
- بعد `POST /courses/sections/{sectionId}/quiz` مفيش غير `PATCH .../quiz/questions/{questionId}`، وده بيعدّل `text` و `correctOptionId` بس.
- مينفعش نضيف سؤال، ولا نحذف سؤال، ولا نضيف أو نعدّل أو نحذف اختيار (option).
- **المطلوب** (يكفي واحد من دول):
  - `POST /courses/sections/{sectionId}/quiz/questions`
  - `DELETE /courses/sections/{sectionId}/quiz/questions/{questionId}`
  - `PATCH .../questions/{questionId}` يقبل `type` و `options[]`
  - أو `PATCH .../quiz` يقبل `questions[]` كاملة ويستبدلها

### 3. بيانات الكورس في طلبات الشراء
- في `GET /course-orders`، كل `items[]` فيها `courseId` و `price` بس.
- عشان نعرض اسم الكورس بنضطر نجيب كل الكورسات ونطابقها.
- **المطلوب:** `items[].course` يكون فيه `{ id, thumbnail, translations[{locale,title}] }`.

### 4. شكل الـ responses مش موثّق في Swagger
- مفيش ولا endpoint موثّق ليه response schema.
- أكدنا الأشكال دي بالتجربة: `GET /courses` و `GET /courses/{id}` و `GET /categories` و `GET /course-orders`.
- **محتاجين توثيق الأشكال دي بالذات:**
  - `GET /courses/sections/{sectionId}/quiz`: هل الكويز جوه `data.quiz` ولا `data` مباشرة؟ وهل `options[].isCorrect` بيرجع للأدمن؟
  - `GET /courses/quiz/{quizId}/submissions`: هل `data.submissions` ولا array مباشرة؟ وهل فيه pagination؟
  - `GET /courses/quiz/{quizId}/submissions/{submissionId}`: محتاجين في كل answer:
    - `id` (اللي بيتبعت في `grade` باسم `answerId`)
    - `question { text, type }`
    - `selectedOption { text }`
    - `writtenAnswer`
    - `isCorrect`
    - `feedback`
    
    ومحتاجين كمان `student { name, email }` و `score` و `passed`.
  - `section.quiz` اللي راجع جوه `GET /courses/{id}`: فيه `id` و `title` ولا لأ؟ (الفرونت بيعتمد عليهم).
  - response بتاع `POST /courses` و `PATCH /courses/{id}`: هل الكورس جوه `data.course`؟

  الفرونت حالياً بيقرا الأشكال دي بشكل دفاعي، يعني بيجرب كذا احتمال.

---

## 🟠 عدم اتساق

### 5. شكل الـ pagination مختلف
| Endpoint | الشكل |
|---|---|
| `/courses`, `/categories` | `{ page, limit, totalItems, totalPages, hasNextPage }` |
| `/course-orders` | `{ page, limit, total }` |

**المقترح:** شكل واحد في كل الـ API.

### 6. شكل الأخطاء مختلف
- أخطاء الـ validation: `{ "message": "Validation failed", "status": 400, "errors": ["..."] }`
- باقي الأخطاء: `{ "message": "error", "status": 404, "lang": "ltr", "error": "Course not found." }`. هنا `message` قيمتها كلمة "error" والرسالة الحقيقية في `error`.

**المقترح:** `message` تكون دايماً الرسالة اللي بتظهر لليوزر، و `errors[]` اختيارية.

كمان حقل `lang` بيرجع `rtl` أو `ltr`، وده اتجاه الكتابة مش لغة. يا يتغير اسمه لـ `dir` يا يرجّع `ar` أو `en`.

### 7. حالة طلب الشراء
- `GET /course-orders?status=` بيقبل `pending` و `PENDING` الاتنين.
- الـ response بيرجع uppercase.
- `PUT /course-orders/{id}/status` بيقبل lowercase بس (`approved|rejected`).

**المقترح:** uppercase في كل حتة.

### 8. endpoints مكررة للطالب بقواعد validation مختلفة
| الحاجة | المسار 1 | المسار 2 | الفرق |
|---|---|---|---|
| تقييم | `POST /courses/{id}/reviews` | `POST /student/courses/{courseId}/reviews` | `comment` اختياري في الأول وإجباري (min 2) في التاني |
| تسجيل | `POST /courses/{courseId}/enroll` | `POST /student/courses/{courseId}/enroll` | — |
| حل كويز | `POST /courses/quiz/{quizId}/submit` | `POST /student/quizzes/{quizId}/submit` | `answers` من غير minItems في الأول، و minItems 1 في التاني |

**المطلوب:** نعرف أنهي واحد المعتمد، والتاني يتشال أو يتعمله deprecated.

### 9. 401 مقابل 403
الفرونت محتاج يفرّق بين حالتين:

- **401:** التوكن مش صالح أو منتهي، والمفروض نعمل logout.
- **403:** التوكن سليم بس اليوزر معندوش صلاحية.

**المطلوب:** نتأكد إن الباك ملتزم بالقاعدة دي في كل الـ endpoints.

---

## 🟡 أسئلة وسلوك محتاج يتوضح

10. **`PATCH /courses/{id}` مع `translations[]`:** هل بيعمل upsert لكل locale ولا بيستبدل الكل؟ وإزاي نحذف ترجمة لغة معينة؟
11. **`PATCH /courses/{id}` مع `sections[]`:** هل بيستبدل الأقسام والدروس الموجودة؟ الفرونت مش بيبعت `sections` في التعديل، وبيدير الأقسام من الـ endpoints بتاعتها.
12. **الحالة `SCHEDULED`:** هل `scheduledAt` إجباري معاها؟ وهل فيه job بينشر الكورس أوتوماتيك في الميعاد؟
13. **`totalLessonsCount` و `durationHours`:** بيتقبلوا كـ input. الأفضل يتحسبوا في السيرفر من الدروس (عدد الدروس ومجموع `durationMinutes`). هل ده بيحصل فعلاً لما درس يتضاف أو يتمسح؟
14. **مسح كورس عليه طلاب مسجلين أو طلبات شراء:** إيه اللي بيحصل؟ الأفضل يترفض الطلب ويتقال للأدمن يأرشف بدل ما يمسح.
15. **`GET /courses/sections/{sectionId}/quiz`:** بيرجّع 404 لو القسم ملوش كويز. ده مقبول، والفرونت بيتعامل معاه، بس ياريت يتوثق أو يرجّع `200` و `data: null`.

---

## 🟢 تحسينات مقترحة

16. **إخفاء التقييمات:** الحقل `reviews[].isHidden` موجود، بس مفيش endpoint للأدمن يخفي أو يحذف تقييم. مقترح: `PATCH /courses/reviews/{reviewId}` بـ body `{ isHidden }`.
17. **الطلاب المسجلين في كورس:** مقترح `GET /courses/{id}/students` بـ pagination، يرجّع الطلاب ونسبة تقدم كل واحد.
18. **إعادة ترتيب الأقسام والدروس:** مقترح endpoint جماعي `PATCH /courses/{id}/reorder` بـ body `{ sections: [{id, order, lessons:[{id, order}]}] }`، بدل request لكل عنصر.
19. **رفع الإيصال:** `receiptUrl` موجود في الطلب، بس `POST /course-orders` مفيهوش رفع إيصال.
20. **صورة التصنيف:** `categories[].image` موجود، بس مفيش رفع صورة للتصنيف.
21. **`servers` في Swagger:** فيها `https://perfect-due.com` على إنه Production Server، وده غالباً غلط.
