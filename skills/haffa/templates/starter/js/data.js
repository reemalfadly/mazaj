// data.js: sample catalogue for the mockup. Every title, author and line of text here is invented.
// METAPHOR HOOK: replace with the product's own catalogue (same fields). The reader's name is in content.<lang>.json.
(function () {
  'use strict';
  const IWD = window.IWD;

  // Book cloths: board color, foil (title stamping) and the ink of the cover text.
  const CLOTH = {
    lapis:     { bg: '#1d3f7a', foil: '#e9cf8f', ink: '#ffffff' },
    oxblood:   { bg: '#7d2420', foil: '#ecd39a', ink: '#ffffff' },
    plum:      { bg: '#59285a', foil: '#e7cfa0', ink: '#ffffff' },
    saffron:   { bg: '#d19a35', foil: '#3a2a0e', ink: '#1f1607' },
    forest:    { bg: '#23573f', foil: '#e8d39d', ink: '#ffffff' },
    umber:     { bg: '#5e3c22', foil: '#ecd2a0', ink: '#ffffff' },
    verdigris: { bg: '#19665f', foil: '#eed6a2', ink: '#ffffff' },
    slate:     { bg: '#3b4655', foil: '#e9d3a2', ink: '#ffffff' },
  };

  // v = cover layout (0, 1 or 2). gilt = gold page edges (shown on the shelf and in the WebGL edge).
  const AR = {
    books: [
      { id: 'harbor', title: 'مرفأ الطائرات الورقية', author: 'ليان العطّار', section: 'رواية', cloth: 'lapis', pages: 236, v: 0, gilt: true,
        blurb: 'مدينة ساحلية يرسل أطفالها طائرات ورقية إلى السفن البعيدة، وفتاة تنتظر أن تعود إليها واحدة منها برسالة.',
        binding: 'قماش لازوردي، حواف مذهّبة', date: 'الطبعة الأولى' },
      { id: 'lamps', title: 'دفتر المصابيح', author: 'سامر النسّاج', section: 'قصص', cloth: 'umber', pages: 152, v: 2,
        blurb: 'تسع قصص عن حارس مصابيح يدوّن في دفتره أسماء من يمرّون تحت ضوئه كل ليلة.', binding: 'قماش بنّي، ختم ذهبي', date: 'الطبعة الثانية' },
      { id: 'orchard', title: 'بستان في الطابق العلوي', author: 'دانة الخيّاط', section: 'رواية', cloth: 'forest', pages: 264, v: 1,
        blurb: 'عائلة تزرع بستانًا كاملًا على سطح عمارة قديمة، ثم تكتشف أن الأشجار تتذكّر.', binding: 'قماش أخضر، ختم ذهبي', date: 'الطبعة الأولى' },
      { id: 'cranes', title: 'حين تعود الكراكي', author: 'هالة الزجّاج', section: 'شعر', cloth: 'plum', pages: 96, v: 1,
        blurb: 'قصائد عن الطيور المهاجرة وعن البيوت التي تتركها نوافذها مفتوحة.', binding: 'قماش أرجواني، ختم ذهبي', date: 'الطبعة الأولى' },
      { id: 'map', title: 'خريطة لمدينة تنام', author: 'يزن الفخراني', section: 'رحلات', cloth: 'slate', pages: 184, v: 2,
        blurb: 'رحلة ليلية في مدينة لا يعرف أحد اسمها، تُرسم خريطتها شارعًا بعد شارع.', binding: 'قماش رمادي، ختم ذهبي', date: 'الطبعة الأولى' },
      { id: 'moon', title: 'القمر الذي أضاع ظلّه', author: 'تالا الصبّاغ', section: 'أطفال', cloth: 'saffron', pages: 48, v: 0,
        blurb: 'قمر صغير يبحث عن ظلّه في كل بيوت الحيّ، فيجده نائمًا تحت سرير طفل.', binding: 'قماش زعفراني، حبر داكن', date: 'الطبعة الثالثة' },
      { id: 'letters', title: 'رسائل إلى النافذة', author: 'ليان العطّار', section: 'نصوص', cloth: 'oxblood', pages: 128, v: 2, gilt: true,
        blurb: 'رسائل قصيرة كُتبت على زجاج نافذة، يمحوها المطر ويعيد الصباح كتابتها.', binding: 'قماش عنّابي، حواف مذهّبة', date: 'الطبعة الأولى' },
      { id: 'quiet', title: 'تمارين في الإصغاء', author: 'مازن الصفّار', section: 'فكر', cloth: 'verdigris', pages: 210, v: 0,
        blurb: 'مقالات في الانتباه البطيء، وفي القراءة التي لا تستعجل نهايتها.', binding: 'قماش زنجاري، ختم ذهبي', date: 'الطبعة الأولى' },
    ],
    featured: 'harbor',
    chips: ['رواية', 'شعر', 'أطفال', 'ليان العطّار', 'مدينة'],
    chapter: 'الفصل الأول: الرياح الشمالية',
    // Original sample text written for this starter.
    pages: [
      'في مدينتنا لا ينتظر أحد البريد. ننتظر الريح. حين تهبّ الرياح الشمالية في آخر الشتاء، يصعد الأطفال إلى أسطح البيوت بطائراتهم الورقية، ويكتب كلّ واحد منهم سطرًا على جناحها، ثم يفلت الخيط.',
      'كانت أمي تقول إن الطائرات لا تضيع، وإنها تهبط على سطح سفينة بعيدة، فيقرأ البحّارة السطر، ويكتبون تحته سطرًا آخر، ويعيدونها مع أول ريح جنوبية.',
      'لم أصدّقها حتى العاشرة. في ذلك الربيع هبطت على سطحنا طائرة زرقاء لم أصنعها، على جناحها خطّ لا أعرفه: «وصلت رسالتك. البحر هنا أهدأ مما تظنّين».',
      'خبّأتها في الصندوق تحت السرير، مع الأشياء التي لا تُحكى. وصرت أصعد إلى السطح كل مساء، لا لأطيّر شيئًا، بل لأعدّ الطائرات العائدة وأحفظ ألوانها.',
      'في السنة التالية كتبت على جناح طائرتي سؤالًا واحدًا، وأفلتّ الخيط قبل أن أندم. رأيتها تصغر فوق الماء حتى صارت نقطة، ثم صارت لا شيء.',
      'وانتظرت. تعلّمت من الانتظار أن بعض الرسائل لا تُقرأ بالعين، بل بالصبر؛ وأن الريح، مثل الكتب، تعيد إليك ما أرسلته حين تصبح مستعدًّا لقراءته.',
    ],
    library: [
      { id: 'harbor', progress: 0.36, page: 84, state: 'reading' },
      { id: 'cranes', progress: 0.62, page: 59, state: 'reading' },
      { id: 'quiet', progress: 1, page: 210, state: 'done' },
      { id: 'moon', progress: 1, page: 48, state: 'done' },
      { id: 'map', progress: 0.12, page: 22, state: 'reading' },
    ],
    hues: { 'رواية': '#8c2a25', 'قصص': '#234a8a', 'شعر': '#6a2f6b', 'رحلات': '#46505e', 'أطفال': '#8a5e0f', 'نصوص': '#1d6e66', 'فكر': '#2a6047' },
  };

  const EN = {
    books: [
      { id: 'harbor', title: 'The Paper-Kite Harbour', author: 'Ilse Marrow', section: 'Novel', cloth: 'lapis', pages: 236, v: 0, gilt: true,
        blurb: 'A coastal town whose children send paper kites to far-off ships, and a girl who waits for one of them to come back with a letter.',
        binding: 'Lapis cloth, gilt edges', date: 'First edition' },
      { id: 'lamps', title: 'The Lamplighter’s Ledger', author: 'Tobin Vale', section: 'Stories', cloth: 'umber', pages: 152, v: 2,
        blurb: 'Nine stories about a lamplighter who writes down the name of everyone who passes under his light.', binding: 'Umber cloth, gold stamp', date: 'Second edition' },
      { id: 'orchard', title: 'An Orchard Upstairs', author: 'Noor Halden', section: 'Novel', cloth: 'forest', pages: 264, v: 1,
        blurb: 'A family plants a whole orchard on the roof of an old building, then learns that the trees remember.', binding: 'Green cloth, gold stamp', date: 'First edition' },
      { id: 'cranes', title: 'When the Cranes Return', author: 'Mira Lowe', section: 'Poetry', cloth: 'plum', pages: 96, v: 1,
        blurb: 'Poems about migrating birds and the houses that leave their windows open.', binding: 'Plum cloth, gold stamp', date: 'First edition' },
      { id: 'map', title: 'A Map for a Sleeping City', author: 'Cassius Penn', section: 'Travel', cloth: 'slate', pages: 184, v: 2,
        blurb: 'A night walk through a city nobody can name, mapped one street at a time.', binding: 'Slate cloth, gold stamp', date: 'First edition' },
      { id: 'moon', title: 'The Moon Who Lost Its Shadow', author: 'Pia Sorrel', section: 'Children', cloth: 'saffron', pages: 48, v: 0,
        blurb: 'A small moon searches every house on the street for its shadow and finds it asleep under a child’s bed.', binding: 'Saffron cloth, dark ink', date: 'Third edition' },
      { id: 'letters', title: 'Letters to the Window', author: 'Ilse Marrow', section: 'Prose', cloth: 'oxblood', pages: 128, v: 2, gilt: true,
        blurb: 'Short letters written on a windowpane: the rain wipes them away, the morning writes them again.', binding: 'Oxblood cloth, gilt edges', date: 'First edition' },
      { id: 'quiet', title: 'Exercises in Listening', author: 'Aldo Fenwick', section: 'Essays', cloth: 'verdigris', pages: 210, v: 0,
        blurb: 'Essays on slow attention, and on reading that is in no hurry to end.', binding: 'Verdigris cloth, gold stamp', date: 'First edition' },
    ],
    featured: 'harbor',
    chips: ['Novel', 'Poetry', 'Children', 'Ilse Marrow', 'city'],
    chapter: 'Chapter One: The North Wind',
    pages: [
      'Nobody in our town waits for the post. We wait for the wind. When the north wind comes at the end of winter, the children climb to the rooftops with their paper kites, each writes one line on a wing, and lets go of the string.',
      'My mother said the kites never get lost. They land on the deck of a distant ship, the sailors read the line, write another under it, and send the kite home on the first southern wind.',
      'I did not believe her until I was ten. That spring a blue kite I had not made landed on our roof, and on its wing, in a hand I did not know: “Your letter arrived. The sea is calmer here than you think.”',
      'I hid it in the box under my bed, with the things one does not tell. Every evening I climbed to the roof, not to fly anything, but to count the kites coming back and learn their colours.',
      'The next year I wrote a single question on my kite and let go before I could regret it. I watched it shrink over the water until it was a dot, and then nothing.',
      'And I waited. Waiting taught me that some letters are read with patience rather than the eyes, and that the wind, like books, gives back what you sent once you are ready to read it.',
    ],
    library: AR.library,
    hues: { Novel: '#8c2a25', Stories: '#234a8a', Poetry: '#6a2f6b', Travel: '#46505e', Children: '#8a5e0f', Prose: '#1d6e66', Essays: '#2a6047' },
  };

  const D = (IWD.data = document.documentElement.lang === 'ar' ? AR : EN);
  D.cloth = CLOTH;
  D.byId = (id) => D.books.find((b) => b.id === id);
  D.library = D.library.map((m) => Object.assign({}, m)); // a working copy the mockup can change
})();
