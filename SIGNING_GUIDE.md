# دليل توقيع التطبيق

## 1) إنشاء ملف المفاتيح (مرة واحدة)
```bash
keytool -genkeypair -v -storetype JKS -keystore release.jks -alias tajweed-mushaf \
  -keyalg RSA -keysize 2048 -validity 10000
```
سيطلب كلمة مرور الملف وكلمة مرور المفتاح وبيانات الشهادة. (ملف `release.jks` جاهز أُرفق لك منفصلاً عن المستودع.)

## 2) تحويله إلى Base64
```bash
base64 -w0 release.jks        # Linux
base64 -i release.jks | tr -d '\n'   # macOS
```

## 3) الأسرار الأربعة في GitHub
*Settings → Secrets and variables → Actions → New repository secret*

- `KEYSTORE_BASE64` ← ناتج الخطوة 2 (سطر واحد)
- `KEYSTORE_PASSWORD` ← كلمة مرور الملف
- `KEY_ALIAS` ← `tajweed-mushaf`
- `KEY_PASSWORD` ← كلمة مرور المفتاح

أو دفعة واحدة عبر GitHub CLI: `gh secret set NAME --repo USER/REPO` لكل سر.

## 4) تحذيرات
- **احتفظ بنسخة احتياطية** من `release.jks` وكلمتي المرور في مكان آمن خارج GitHub: فقدانه يعني تعذّر تحديث التطبيق بنفس التوقيع.
- لا تُرفع الأسرار ولا `release.jks` إلى المستودع أبداً (`.gitignore` يمنع ذلك).
- عند الرفع إلى Google Play فعِّل *Play App Signing* واستخدم هذا المفتاح كمفتاح رفع (upload key).
