<div align="center">

# مزاج · Mazaj

**سوّها بمزاج**

**خمس مهارات لـ Claude Code في إضافة وحدة. تختار منها اللي يعجبك.**

*Five immersive web-design skills for Claude Code in one plugin. Pick the one you like.*

<img src="media/mazaj-demo.gif" width="320" alt="مزاج: حِبْر وأسطرلاب وحافّة وشُعاع وسَدو">

</div>

<div dir="rtl">

## المهارات

| المهارة | تبني لك |
|---|---|
| **حِبْر** Hibr | حبر حيّ يكتب اسم موقعك. للنشر والمجلات والنشرات |
| **أسطرلاب** Astrolabe | بطاقات معدن تلمع وينحفر عليها اسمك. للنوادي والعضويات الفاخرة |
| **حافّة** Haffa | رفوف كتب تقلّب صفحاتها أمامك. للمكتبات وتطبيقات القراءة |
| **شُعاع** Shuaa | متجر بكاشير حيّ وشعاع ليزر. للأسواق والتجارة الإلكترونية |
| **سَدو** Sadu | لوحة تحكم تنسج شغلك من خيوط ملوّنة. للوحات الإدارة |

ومعها **مُخرج الويب الغامر**: يدرس مراجعك، ويختار لك استعارة واحدة، ويبني نموذجًا تفاعليًا، ولا يكتب كود الإنتاج قبل اعتمادك.

## التثبيت

داخل Claude Code، شغّل الأمرين:

</div>

```
/plugin marketplace add reemalfadly/mazaj
/plugin install mazaj@mazaj
```

<div dir="rtl">

## الاستعمال

اكتب بكلماتك:

</div>

```
صمّم لي موقع محمصة قهوة بأسلوب حِبْر
```

<div dir="rtl">

أو استعمل الأمر `/mazaj:mockup` وبعده وصف موقعك. الناتج نموذج يُفتح بنقرة مزدوجة، بلا خادم وبلا CDN، عربي من اليمين لليسار وإنجليزي، نهاري وليلي، وفيه نسخة هادئة لمن يفضّل حركة أقل.

## المتطلبات

Python 3.9 أو أحدث، وNode.js 20 أو أحدث. يحتاج اتصالًا بالإنترنت مرة واحدة عند إنشاء كل نموذج لتنزيل three.js، وبعدها يعمل دونه.

## الخصوصية والترخيص

كل شيء يعمل على جهازك ولا يُرفع منه شيء. الاستعمال مجاني لعملك ولعملائك، وما تصنعه لك. ويُمنع بيع الإضافة أو إعادة تغليفها. التفاصيل في `LICENSE`.

</div>

---

<div align="center">

**English**

</div>

Mazaj bundles five concept skills for Claude Code, each with its own 3D motion and a working starter: **Hibr** (ink), **Astrolabe** (engraved brass), **Haffa** (the fore-edge of a book), **Shuaa** (the checkout scan line) and **Sadu** (the loom). A director skill studies your references, picks one metaphor, builds a self-contained interactive mockup, and asks for your approval before any production code.

```
/plugin marketplace add reemalfadly/mazaj
/plugin install mazaj@mazaj
```

Then ask in plain words, or run `/mazaj:mockup <your brief>`. Requires Python 3.9+ and Node.js 20+. Everything runs on your machine. Free to use for your own and your clients' work; no reselling or repackaging (see `LICENSE`).
