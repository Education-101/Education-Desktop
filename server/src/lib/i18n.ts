/*
 * Server messages in the desktop app's language (en / fr / ar).
 *
 * The server builds its messages in English. translate() turns a finished
 * English message into French or Arabic: an exact entry, or a template whose
 * {values} are taken from the message ("Level 2 needs 3 more classes") and
 * translated in turn ("Level 2" → "Niveau 2"). Names and numbers stay as they are.
 */

export type Lang = 'en' | 'fr' | 'ar';

/** The request's language, from the Accept-Language header the desktop app sends. */
export const langOf = (header: string | string[] | undefined): Lang => {
  const value = (Array.isArray(header) ? header[0] : header ?? '').trim().slice(0, 2).toLowerCase();
  return value === 'fr' || value === 'ar' ? value : 'en';
};

/** [English, French, Arabic]. {name} = a value kept from the English message. */
const MESSAGES: [string, string, string][] = [
  // ── pieces used inside other messages ──────────────────────────────────────
  ['{n} h/week', '{n} h/semaine', '{n} س/أسبوع'],
  ['{n} h', '{n} h', '{n} س'],
  ['{n} h {m}', '{n} h {m}', '{n} س {m}'],
  ['{n} subject', '{n} matière', '{n} مادة'],
  ['{n} subjects', '{n} matières', '{n} مواد'],
  ['{n} class', '{n} classe', '{n} قسم'],
  ['{n} classes', '{n} classes', '{n} أقسام'],
  ['{a} and {b}', '{a} et {b}', '{a} و{b}'],
  ['Level {n}', 'Niveau {n}', 'المستوى {n}'],
  ['Level {n} – {branch}', 'Niveau {n} – {branch}', 'المستوى {n} – {branch}'],
  ['Level {n} - {branch}', 'Niveau {n} - {branch}', 'المستوى {n} - {branch}'],
  ['Subject {n}', 'Matière {n}', 'المادة {n}'],
  ['{name} ({n} h)', '{name} ({n} h)', '{name} ({n} س)'],
  ['{field}: {message}', '{field} : {message}', '{field}: {message}'],
  ['PCs', 'ordinateurs', 'حواسيب'],
  ['PC', 'ordinateur', 'حاسوب'],
  ['Projector / smart board', 'vidéoprojecteur / tableau interactif', 'جهاز عرض / سبورة تفاعلية'],
  ['Lab benches (physique)', 'paillasses (physique)', 'طاولات مخبر (فيزياء)'],
  ['Lab benches (SVT)', 'paillasses (SVT)', 'طاولات مخبر (علوم الحياة والأرض)'],
  ['Sports ground / gym', 'terrain de sport / gymnase', 'ملعب رياضي / قاعة رياضة'],
  ['Technology workshop', 'atelier de technologie', 'ورشة تكنولوجيا'],

  // ── Issues: setup ──────────────────────────────────────────────────────────
  ['No levels yet', 'Aucun niveau', 'لا توجد مستويات بعد'],
  ['Levels hold the curriculum (subjects and weekly hours) and the student numbers.', 'Les niveaux portent le programme (matières et heures par semaine) et les effectifs.', 'تحمل المستويات البرنامج (المواد والساعات الأسبوعية) وأعداد التلاميذ.'],
  ['Add the levels this school teaches, with their students and subjects', 'Ajoutez les niveaux de cet établissement, avec leurs élèves et leurs matières', 'أضف المستويات التي تدرّسها المؤسسة مع تلاميذها وموادها'],
  ['No teachers yet', 'Aucun enseignant', 'لا يوجد أساتذة بعد'],
  ['Teaching hours can only be checked once teachers and their subjects are added.', "Les heures d'enseignement ne peuvent être vérifiées qu'une fois les enseignants et leurs matières ajoutés.", 'لا يمكن التحقق من ساعات التدريس إلا بعد إضافة الأساتذة وموادهم.'],
  ['Add teachers with the subjects they teach and their weekly hour limit', "Ajoutez les enseignants avec leurs matières et leur limite d'heures par semaine", 'أضف الأساتذة مع المواد التي يدرّسونها وحدّ ساعاتهم الأسبوعية'],
  ['{label} has no subjects', "{label} n'a aucune matière", 'لا توجد مواد لـ{label}'],
  ['{classes} in this level have nothing to study yet.', "{classes} de ce niveau n'ont encore rien à étudier.", 'ليس لـ{classes} في هذا المستوى ما تدرسه بعد.'],
  ['Assign subjects and weekly hours to {label}', 'Affectez des matières et des heures par semaine à {label}', 'أسند المواد والساعات الأسبوعية إلى {label}'],

  // ── Issues: classes ────────────────────────────────────────────────────────
  ['Add {classes} to {label}', 'Ajoutez {classes} à {label}', 'أضف {classes} إلى {label}'],
  ['Or allow up to {n} students per class (now {max})', "Ou autorisez jusqu'à {n} élèves par classe (actuellement {max})", 'أو اسمح بحتى {n} تلميذًا في القسم (حاليًا {max})'],
  ['{label} needs {n} more class', '{label} a besoin de {n} classe de plus', 'يحتاج {label} إلى {n} قسم إضافي'],
  ['{label} needs {n} more classes', '{label} a besoin de {n} classes de plus', 'يحتاج {label} إلى {n} أقسام إضافية'],
  ['{total} students with at most {max} per class need {classes}; there is {have}.', '{total} élèves à {max} maximum par classe demandent {classes} ; il y en a {have}.', '{total} تلميذ بحد أقصى {max} في القسم يحتاجون {classes}؛ يوجد {have}.'],
  ['{total} students with at most {max} per class need {classes}; there are {have}.', '{total} élèves à {max} maximum par classe demandent {classes} ; il y en a {have}.', '{total} تلميذ بحد أقصى {max} في القسم يحتاجون {classes}؛ يوجد {have}.'],
  ['{label} has more classes than its students fill', '{label} a plus de classes que ses élèves ne remplissent', 'لدى {label} أقسام أكثر مما يملؤه تلاميذه'],
  ['{total} students across {classes} is about {avg} per class, below the minimum of {min}.', '{total} élèves répartis sur {classes}, cela fait environ {avg} par classe, sous le minimum de {min}.', '{total} تلميذ على {classes} أي نحو {avg} في القسم، أقل من الحد الأدنى {min}.'],
  ['Merge into {classes}', 'Regroupez en {classes}', 'ادمجها في {classes}'],
  ['Or lower the minimum class size to {n}', "Ou abaissez l'effectif minimum par classe à {n}", 'أو خفّض الحد الأدنى لعدد تلاميذ القسم إلى {n}'],
  ['{label}: {n} students not placed in a class', '{label} : {n} élèves sans classe', '{label}: {n} تلميذ دون قسم'],
  ['{label}: {n} students more in classes than in the level', '{label} : {n} élèves de plus dans les classes que dans le niveau', '{label}: {n} تلميذ في الأقسام أكثر من المستوى'],
  ['The level has {total} students; its classes hold {n}.', 'Le niveau compte {total} élèves ; ses classes en accueillent {n}.', 'يضم المستوى {total} تلميذًا؛ وتضم أقسامه {n}.'],
  ['Place the remaining {n} students in a class', 'Placez les {n} élèves restants dans une classe', 'ضع التلاميذ الـ{n} المتبقين في قسم'],
  ["Or correct the level's total to {n}", "Ou corrigez l'effectif du niveau à {n}", 'أو صحّح مجموع المستوى إلى {n}'],
  ["Correct the level's total to {n}", "Corrigez l'effectif du niveau à {n}", 'صحّح مجموع المستوى إلى {n}'],
  ['Or fix the class student counts', 'Ou corrigez les effectifs des classes', 'أو صحّح أعداد تلاميذ الأقسام'],
  ['Class {name} is over the limit by {n}', 'La classe {name} dépasse la limite de {n}', 'القسم {name} يتجاوز الحد بـ{n}'],
  ['{n} students; {label} allows at most {max}.', '{n} élèves ; {label} en autorise {max} au maximum.', '{n} تلميذ؛ يسمح {label} بـ{max} كحد أقصى.'],
  ['Move {n} students to {name} ({count}/{max})', 'Déplacez {n} élèves vers {name} ({count}/{max})', 'انقل {n} تلاميذ إلى {name} ({count}/{max})'],
  ['Open another class in {label}', 'Ouvrez une autre classe en {label}', 'افتح قسمًا آخر في {label}'],
  ["Or raise {label}'s maximum to {n}", 'Ou portez le maximum de {label} à {n}', 'أو ارفع الحد الأقصى لـ{label} إلى {n}'],
  ['Class {name} is below the minimum size', "La classe {name} est sous l'effectif minimum", 'القسم {name} أقل من الحد الأدنى'],
  ['{n} students; {label} expects at least {min}.', '{n} élèves ; {label} en attend au moins {min}.', '{n} تلميذ؛ يتطلب {label} على الأقل {min}.'],
  ['Merge {name} with another class in {label}', 'Regroupez {name} avec une autre classe de {label}', 'ادمج {name} مع قسم آخر في {label}'],
  ['Or lower the minimum to {n}', 'Ou abaissez le minimum à {n}', 'أو خفّض الحد الأدنى إلى {n}'],

  // ── Issues: teachers and hours ─────────────────────────────────────────────
  ['Hire a {subject} teacher for {hours}', 'Recrutez un enseignant de {subject} pour {hours}', 'انتدب أستاذ {subject} لـ{hours}'],
  ['Hire an {subject} teacher for {hours}', 'Recrutez un enseignant de {subject} pour {hours}', 'انتدب أستاذ {subject} لـ{hours}'],
  ["Add {subject} to {teacher}'s subjects ({hours} free)", 'Ajoutez {subject} aux matières de {teacher} ({hours} libres)', 'أضف {subject} إلى مواد {teacher} ({hours} متاحة)'],
  ['Or raise the weekly limit of {teachers}', 'Ou augmentez la limite hebdomadaire de {teachers}', 'أو ارفع الحد الأسبوعي لـ{teachers}'],
  ['{subject} needs {hours} across {classes}, and no active teacher teaches it.', "{subject} demande {hours} sur {classes}, et aucun enseignant actif ne l'enseigne.", 'تحتاج {subject} إلى {hours} على {classes}، ولا يدرّسها أي أستاذ نشط.'],
  ['{subject} needs {hours} across {classes}; {teachers} can give {given}.', '{subject} demande {hours} sur {classes} ; {teachers} peuvent assurer {given}.', 'تحتاج {subject} إلى {hours} على {classes}؛ يمكن لـ{teachers} تقديم {given}.'],
  ['{subject} needs {hours} across {classes}; {teachers} can give {given} once their other subjects are covered.', '{subject} demande {hours} sur {classes} ; {teachers} peuvent assurer {given} une fois leurs autres matières couvertes.', 'تحتاج {subject} إلى {hours} على {classes}؛ يمكن لـ{teachers} تقديم {given} بعد تغطية موادهم الأخرى.'],
  ['No teacher for {subject}', 'Aucun enseignant pour {subject}', 'لا يوجد أستاذ لـ{subject}'],
  ['{subject} is {hours} short', 'Il manque {hours} en {subject}', 'ينقص {subject} {hours}'],
  ['{teacher} has no subjects', "{teacher} n'a aucune matière", 'لا توجد مواد لـ{teacher}'],
  ['{hours} of teaching time is unused.', "{hours} d'enseignement ne sont pas utilisées.", '{hours} من وقت التدريس غير مستعملة.'],
  ['Add the subjects {teacher} can teach', 'Ajoutez les matières que {teacher} peut enseigner', 'أضف المواد التي يمكن لـ{teacher} تدريسها'],

  // ── Issues: assignments ────────────────────────────────────────────────────
  ['{teacher} is inactive but still teaches {subject} to {cls}', '{teacher} est inactif mais enseigne encore {subject} à {cls}', '{teacher} غير نشط لكنه ما زال يدرّس {subject} لـ{cls}'],
  ['Inactive teachers are left out of the timetable.', "Les enseignants inactifs sont exclus de l'emploi du temps.", 'لا يُدرج الأساتذة غير النشطين في جدول الأوقات.'],
  ['Assign another {subject} teacher to {cls}', 'Affectez un autre enseignant de {subject} à {cls}', 'أسند أستاذ {subject} آخر إلى {cls}'],
  ['Or mark {teacher} active', 'Ou marquez {teacher} comme actif', 'أو اجعل {teacher} نشطًا'],
  ["{cls} is assigned {subject}, which its level doesn't study", "{cls} a {subject}, que son niveau n'étudie pas", 'أُسندت {subject} إلى {cls} ومستواه لا يدرسها'],
  ['{label} has no {subject} in its curriculum.', "{label} n'a pas {subject} dans son programme.", 'ليس في برنامج {label} مادة {subject}.'],
  ['Remove the assignment', "Supprimez l'affectation", 'احذف الإسناد'],
  ['Or add {subject} to {label}', 'Ou ajoutez {subject} à {label}', 'أو أضف {subject} إلى {label}'],
  ['{teacher} is assigned {hours}, over their limit', '{teacher} a {hours}, au-delà de sa limite', 'أُسندت إلى {teacher} {hours}، أكثر من حده'],
  ["{teacher}'s limit is {hours}: {extra} too many.", 'La limite de {teacher} est de {hours} : {extra} de trop.', 'حد {teacher} هو {hours}: {extra} زائدة.'],
  ["{teacher}'s limit is {hours}: {extra} too many. The timetable leaves those lessons out.", "La limite de {teacher} est de {hours} : {extra} de trop. L'emploi du temps laisse ces cours de côté.", 'حد {teacher} هو {hours}: {extra} زائدة. يترك جدول الحصص هذه الحصص جانبًا.'],
  ['Or generate the timetable with "Assign teachers" checked: it moves classes to teachers with free hours', "Ou générez l'emploi du temps avec « Affecter les enseignants » coché : les classes passent à des enseignants qui ont des heures libres", 'أو أنشئ جدول الحصص مع تحديد «إسناد الأساتذة»: تُنقل الأقسام إلى أساتذة لديهم ساعات فارغة'],
  ['Move {hours} of their classes to another teacher', 'Confiez {hours} de ses classes à un autre enseignant', 'انقل {hours} من أقسامه إلى أستاذ آخر'],
  ["Or raise {teacher}'s limit to {n} h", 'Ou portez la limite de {teacher} à {n} h', 'أو ارفع حد {teacher} إلى {n} س'],
  ['{teacher} is assigned more hours than they are available', "{teacher} a plus d'heures que ses disponibilités", 'أُسندت إلى {teacher} ساعات أكثر من أوقات توفره'],
  ['Assigned {hours}, available {available}.', 'Affecté {hours}, disponible {available}.', 'المسند {hours}، المتاح {available}.'],
  ['Add {hours} of availability for {teacher}', 'Ajoutez {hours} de disponibilité pour {teacher}', 'أضف {hours} من أوقات التوفر لـ{teacher}'],
  ['Or move some of their classes to another teacher', 'Ou confiez certaines de ses classes à un autre enseignant', 'أو انقل بعض أقسامه إلى أستاذ آخر'],
  ['No teachers are assigned to classes yet', "Aucun enseignant n'est encore affecté aux classes", 'لم يُعيَّن أي أستاذ للأقسام بعد'],
  ['Once teachers are assigned, missing subjects and overloads are checked per class.', 'Une fois les enseignants affectés, les matières manquantes et les surcharges sont vérifiées par classe.', 'بعد تعيين الأساتذة، يتم التحقق من المواد الناقصة والزيادات لكل قسم.'],
  ['Assign teachers to classes for each subject', 'Affectez des enseignants aux classes pour chaque matière', 'عيّن الأساتذة للأقسام في كل مادة'],
  ['{cls} has no teacher for {subjects}', "{cls} n'a pas d'enseignant pour {subjects}", 'ليس لـ{cls} أستاذ في {subjects}'],
  ['Missing: {list}.', 'Manquant : {list}.', 'الناقص: {list}.'],
  ['{subject}: assign {teacher} ({hours} free)', '{subject} : affectez {teacher} ({hours} libres)', '{subject}: أسندها إلى {teacher} ({hours} متاحة)'],
  ['{subject}: no qualified teacher has {hours} free — hire or free up a {subject2} teacher', "{subject} : aucun enseignant qualifié n'a {hours} de libre — recrutez ou libérez un enseignant de {subject2}", '{subject}: لا يملك أي أستاذ مؤهل {hours} متاحة — انتدب أو حرّر أستاذ {subject2}'],

  // ── Issues: rooms and equipment ────────────────────────────────────────────
  ['No classrooms recorded', 'Aucune salle enregistrée', 'لا توجد قاعات مسجلة'],
  ['Room size and room count checks are skipped.', 'Les vérifications de taille et de nombre de salles sont ignorées.', 'تم تخطي التحقق من سعة القاعات وعددها.'],
  ['Add the classrooms with their capacity', 'Ajoutez les salles avec leur capacité', 'أضف القاعات مع سعتها'],
  ['No room is big enough for {cls}', "Aucune salle n'est assez grande pour {cls}", 'لا توجد قاعة تتسع لـ{cls}'],
  ['{n} students; the largest room holds {largest}.', '{n} élèves ; la plus grande salle en accueille {largest}.', '{n} تلميذ؛ أكبر قاعة تتسع لـ{largest}.'],
  ['Split {cls} into two classes', 'Divisez {cls} en deux classes', 'قسّم {cls} إلى قسمين'],
  ['Or use a room for at least {n}', 'Ou utilisez une salle pour au moins {n}', 'أو استعمل قاعة تتسع لـ{n} على الأقل'],
  ['{classes} share {n} classroom', '{classes} se partagent {n} salle', '{classes} تتقاسم {n} قاعة'],
  ['{classes} share {n} classrooms', '{classes} se partagent {n} salles', '{classes} تتقاسم {n} قاعات'],
  ['Not every class can be taught at the same time.', 'Toutes les classes ne peuvent pas avoir cours en même temps.', 'لا يمكن لكل الأقسام أن تدرس في الوقت نفسه.'],
  ['Add {n} more classroom(s)', 'Ajoutez {n} salle(s)', 'أضف {n} قاعة إضافية'],
  ['Or stagger the timetable so classes take turns', "Ou échelonnez l'emploi du temps pour que les classes alternent", 'أو وزّع جدول الأوقات لتتناوب الأقسام'],
  ['No room has {item} for {subjects}', "Aucune salle n'a {item} pour {subjects}", 'لا توجد قاعة بها {item} لـ{subjects}'],
  ['{subjects} needs {item} ({hours}); until a room has it, these lessons use ordinary classrooms.', "{subjects} a besoin de {item} ({hours}) ; tant qu'aucune salle n'en a, ces cours ont lieu en salle ordinaire.", 'تحتاج {subjects} إلى {item} ({hours})؛ وإلى أن تتوفر قاعة بها، تُدرَّس هذه الحصص في قاعات عادية.'],
  ['{subjects} need {item} ({hours}); until a room has it, these lessons use ordinary classrooms.', "{subjects} ont besoin de {item} ({hours}) ; tant qu'aucune salle n'en a, ces cours ont lieu en salle ordinaire.", 'تحتاج {subjects} إلى {item} ({hours})؛ وإلى أن تتوفر قاعة بها، تُدرَّس هذه الحصص في قاعات عادية.'],
  ["Add {item} to a room's equipment (Classrooms page)", "Ajoutez {item} à l'équipement d'une salle (page Salles)", 'أضف {item} إلى تجهيزات قاعة (صفحة القاعات)'],
  ['Or remove the requirement from {subjects}', "Ou retirez l'exigence de {subjects}", 'أو احذف هذا الشرط من {subjects}'],
  ['Not enough rooms with {item}: {hours} needed', 'Pas assez de salles avec {item} : {hours} nécessaires', 'لا توجد قاعات كافية بها {item}: المطلوب {hours}'],
  ['{subjects} need {hours} in a room with {item}; {n} room with {item2} × {p} periods give {given}.', '{subjects} demandent {hours} dans une salle avec {item} ; {n} salle avec {item2} × {p} créneaux donnent {given}.', 'تحتاج {subjects} إلى {hours} في قاعة بها {item}؛ {n} قاعة بها {item2} × {p} حصة تعطي {given}.'],
  ['{subjects} need {hours} in a room with {item}; {n} rooms with {item2} × {p} periods give {given}.', '{subjects} demandent {hours} dans une salle avec {item} ; {n} salles avec {item2} × {p} créneaux donnent {given}.', 'تحتاج {subjects} إلى {hours} في قاعة بها {item}؛ {n} قاعات بها {item2} × {p} حصة تعطي {given}.'],
  ['Add {item} to {n} more room', 'Ajoutez {item} dans {n} salle de plus', 'أضف {item} إلى {n} قاعة أخرى'],
  ['Add {item} to {n} more rooms', 'Ajoutez {item} dans {n} salles de plus', 'أضف {item} إلى {n} قاعات أخرى'],
  ['Or reduce the weekly hours of {subjects}', 'Ou réduisez les heures hebdomadaires de {subjects}', 'أو قلّص الساعات الأسبوعية لـ{subjects}'],
  ['{n} class have more than 2 students per {item}', '{n} classe a plus de 2 élèves par {item}', '{n} قسم فيه أكثر من تلميذين لكل {item}'],
  ['{n} classes have more than 2 students per {item}', '{n} classes ont plus de 2 élèves par {item}', '{n} أقسام فيها أكثر من تلميذين لكل {item}'],
  ['The best-equipped room has {n} {item}; {list} would share them.', 'La salle la mieux équipée a {n} {item} ; {list} devraient les partager.', 'أفضل قاعة مجهزة بها {n} {item}؛ سيتقاسمها {list}.'],
  ['The best-equipped room has {n} {item}; {list}… would share them.', 'La salle la mieux équipée a {n} {item} ; {list}… devraient les partager.', 'أفضل قاعة مجهزة بها {n} {item}؛ سيتقاسمها {list}…'],
  ['Add {item} so a room has at least {n}', "Ajoutez des {item} pour qu'une salle en ait au moins {n}", 'أضف {item} لتصبح في قاعة {n} على الأقل'],
  ['Or split those lessons into half-groups', 'Ou dédoublez ces cours en demi-groupes', 'أو قسّم هذه الحصص إلى أفواج'],

  // ── Issues: weekly schedule ────────────────────────────────────────────────
  ['No time slots defined', 'Aucun créneau défini', 'لم تُحدد أي حصص'],
  ['Whether each class’s weekly hours fit in the week is not checked.', "On ne vérifie pas si les heures hebdomadaires de chaque classe tiennent dans la semaine.", 'لا يتم التحقق مما إذا كانت ساعات كل قسم تتسع في الأسبوع.'],
  ['Define the weekly time slots (days and periods)', 'Définissez les créneaux de la semaine (jours et heures)', 'حدّد حصص الأسبوع (الأيام والساعات)'],
  ['{label} needs {hours}, the timetable has {n}', "{label} a besoin de {hours}, l'emploi du temps en a {n}", 'يحتاج {label} إلى {hours}، وجدول الأوقات فيه {n}'],
  ["Its subjects add up to more hours than the week's time slots.", 'Ses matières totalisent plus d’heures que les créneaux de la semaine.', 'مجموع ساعات مواده أكثر من حصص الأسبوع.'],
  ["Cut {hours} from {label}'s subjects", 'Retirez {hours} aux matières de {label}', 'احذف {hours} من مواد {label}'],
  ['Or add {hours} of time slots', 'Ou ajoutez {hours} de créneaux', 'أو أضف {hours} من الحصص'],

  // ── Timetable and teacher assignment ───────────────────────────────────────
  ['{teacher} has no available periods', "{teacher} n'a aucun créneau disponible", 'ليس لـ{teacher} أي حصة متاحة'],
  ['{teacher} has reached the {n} h/week limit', '{teacher} a atteint la limite de {n} h/semaine', 'بلغ {teacher} حد {n} س/أسبوع'],
  ['No period left where {cls} and {teacher} are both free', "Il ne reste aucun créneau où {cls} et {teacher} sont libres tous les deux", 'لا توجد حصة يكون فيها {cls} و{teacher} متاحين معًا'],
  ['No room holds {n} students', "Aucune salle n'accueille {n} élèves", 'لا توجد قاعة تتسع لـ{n} تلميذًا'],
  ['No room with {item} holds {n} students', "Aucune salle avec {item} n'accueille {n} élèves", 'لا توجد قاعة بها {item} تتسع لـ{n} تلميذًا'],
  ['No room for {n} students is free when {cls} and {teacher} are', "Aucune salle pour {n} élèves n'est libre quand {cls} et {teacher} le sont", 'لا توجد قاعة لـ{n} تلميذًا متاحة عندما يكون {cls} و{teacher} متاحين'],
  ['No room with {item} for {n} students is free when {cls} and {teacher} are', "Aucune salle avec {item} pour {n} élèves n'est libre quand {cls} et {teacher} le sont", 'لا توجد قاعة بها {item} لـ{n} تلميذًا متاحة عندما يكون {cls} و{teacher} متاحين'],
  ['No teacher is assigned to {cls} for {subject}', "Aucun enseignant n'est affecté à {cls} pour {subject}", 'لم يُعيَّن أي أستاذ لـ{cls} في {subject}'],
  ['No active teacher teaches {subject}', "Aucun enseignant actif n'enseigne {subject}", 'لا يدرّس أي أستاذ نشط {subject}'],
  ['All {n} {subject} teacher is full for {hours} more h/week', "L'unique enseignant de {subject} ({n}) n'a plus {hours} h/semaine de libre", 'أستاذ {subject} ({n}) ليس لديه {hours} س/أسبوع إضافية'],
  ['All {n} {subject} teachers are full for {hours} more h/week', "Les {n} enseignants de {subject} n'ont plus {hours} h/semaine de libre", 'أساتذة {subject} الـ{n} ليس لديهم {hours} س/أسبوع إضافية'],
  ['Set up the weekly schedule (time slots) first', "Définissez d'abord l'horaire de la semaine (créneaux)", 'أعدّ التوقيت الأسبوعي (الحصص) أولًا'],
  ['There is nothing to schedule yet: add classes and give their levels subjects', "Il n'y a rien à planifier : ajoutez des classes et donnez des matières à leurs niveaux", 'لا شيء لبرمجته بعد: أضف أقسامًا وأسند مواد إلى مستوياتها'],

  // ── Building classes ───────────────────────────────────────────────────────
  ['Set the level’s total students first', "Indiquez d'abord l'effectif total du niveau", 'حدّد مجموع تلاميذ المستوى أولًا'],
  ['Set the maximum students per class first', "Indiquez d'abord le maximum d'élèves par classe", 'حدّد الحد الأقصى للتلاميذ في القسم أولًا'],
  ['Classes would have {n} students, below the minimum of {min}', 'Les classes auraient {n} élèves, sous le minimum de {min}', 'سيكون في الأقسام {n} تلميذًا، أقل من الحد الأدنى {min}'],
  ['{total} students only need {n} class; {list} could be removed', '{total} élèves ne demandent que {n} classe ; {list} pourrai(en)t être supprimée(s)', '{total} تلميذ يحتاجون {n} قسم فقط؛ يمكن حذف {list}'],
  ['{total} students only need {n} classes; {list} could be removed', '{total} élèves ne demandent que {n} classes ; {list} pourrai(en)t être supprimée(s)', '{total} تلميذ يحتاجون {n} أقسام فقط؛ يمكن حذف {list}'],

  // ── Exams ──────────────────────────────────────────────────────────────────
  ['The session has no exam days or sittings', "La session n'a ni jours ni séances d'examen", 'لا توجد أيام أو حصص امتحان في هذه الدورة'],
  ['No sitting is long enough for a {length} exam', "Aucune séance n'est assez longue pour un examen de {length}", 'لا توجد حصة طويلة بما يكفي لامتحان مدته {length}'],
  ['Not enough free rooms for its {n} classes in any free sitting', 'Pas assez de salles libres pour ses {n} classes dans aucune séance libre', 'لا توجد قاعات شاغرة كافية لأقسامه الـ{n} في أي حصة متاحة'],
  ['Not enough free supervisors ({n} needed) in any free sitting', 'Pas assez de surveillants libres ({n} nécessaires) dans aucune séance libre', 'لا يوجد مراقبون متاحون كفاية ({n} مطلوبون) في أي حصة متاحة'],
  ['No free sitting left for {label}: add exam days or sittings', "Plus aucune séance libre pour {label} : ajoutez des jours ou des séances d'examen", 'لم تبق حصة متاحة لـ{label}: أضف أيامًا أو حصص امتحان'],
  ['This exam is not in the timetable', "Cet examen n'est pas dans le calendrier", 'هذا الامتحان ليس في الجدول'],
  ['That day or sitting is not part of the exam session', "Ce jour ou cette séance ne fait pas partie de la session d'examens", 'هذا اليوم أو هذه الحصة ليسا ضمن دورة الامتحانات'],
  ["{what} lasts {n} min: it doesn't fit in {start}–{end}", '{what} dure {n} min : il ne tient pas dans {start}–{end}', 'مدة {what} {n} دقيقة: لا تتسع في {start}–{end}'],
  ['{label} already has {n} exams then', '{label} a déjà {n} examens à ce moment', 'لدى {label} {n} امتحانات في ذلك الوقت'],
  ["Can't swap: {what} lasts {n} min and doesn't fit in {start}–{end}", 'Échange impossible : {what} dure {n} min et ne tient pas dans {start}–{end}', 'تعذّر التبادل: مدة {what} {n} دقيقة ولا تتسع في {start}–{end}'],
  ['No free room for {cls} on {date} at {time}', 'Aucune salle libre pour {cls} le {date} à {time}', 'لا توجد قاعة شاغرة لـ{cls} يوم {date} على الساعة {time}'],
  ['Not enough free supervisors on {date} at {time}', 'Pas assez de surveillants libres le {date} à {time}', 'لا يوجد مراقبون متاحون كفاية يوم {date} على الساعة {time}'],
  ['No exam days: check the dates and the weekdays', "Aucun jour d'examen : vérifiez les dates et les jours de la semaine", 'لا توجد أيام امتحان: تحقق من التواريخ وأيام الأسبوع'],
  ['There is nothing to examine yet: add classes and give their levels subjects', "Il n'y a rien à examiner : ajoutez des classes et donnez des matières à leurs niveaux", 'لا شيء للامتحان بعد: أضف أقسامًا وأسند مواد إلى مستوياتها'],
  ['There is already an exam session called {name}', "Il existe déjà une session d'examens nommée {name}", 'توجد بالفعل دورة امتحانات باسم {name}'],
  ['Use HH:MM, e.g. 08:30', 'Utilisez HH:MM, ex. 08:30', 'استعمل HH:MM، مثلًا 08:30'],
  ['Use a date like 2026-12-14', 'Utilisez une date comme 2026-12-14', 'استعمل تاريخًا مثل 2026-12-14'],
  ['Pick at least one exam day', "Choisissez au moins un jour d'examen", 'اختر يوم امتحان واحدًا على الأقل'],
  ['Add at least one sitting', 'Ajoutez au moins une séance', 'أضف حصة واحدة على الأقل'],
  ['A sitting must end after it starts', 'Une séance doit finir après avoir commencé', 'يجب أن تنتهي الحصة بعد بدايتها'],
  ['The end date is before the start date', 'La date de fin est avant la date de début', 'تاريخ النهاية قبل تاريخ البداية'],
  ['An exam session can last at most 90 days', "Une session d'examens dure au plus 90 jours", 'لا تتجاوز دورة الامتحانات 90 يومًا'],

  // ── Errors and form rules ──────────────────────────────────────────────────
  ['{what} not found', '{what} introuvable', '{what} غير موجود'],
  ['Assignment', 'Affectation', 'الإسناد'], ['Exam session', "Session d'examens", 'دورة الامتحانات'], ['Level', 'Niveau', 'المستوى'],
  ['Record', 'Enregistrement', 'السجل'], ['School', 'Établissement', 'المؤسسة'], ['Teacher', 'Enseignant', 'الأستاذ'], ['User', 'Utilisateur', 'المستخدم'],
  ['Class with ID {id}', 'Classe n° {id}', 'القسم رقم {id}'], ['Level with ID {id}', 'Niveau n° {id}', 'المستوى رقم {id}'], ['Teacher with ID {id}', 'Enseignant n° {id}', 'الأستاذ رقم {id}'],
  ['Invalid request', 'Requête invalide', 'طلب غير صالح'],
  ['A record with these values already exists', 'Un enregistrement avec ces valeurs existe déjà', 'يوجد بالفعل سجل بهذه القيم'],
  ['Record not found', 'Enregistrement introuvable', 'السجل غير موجود'],
  ['This record is linked to other records and cannot be changed this way', "Cet enregistrement est lié à d'autres et ne peut pas être modifié ainsi", 'هذا السجل مرتبط بسجلات أخرى ولا يمكن تغييره بهذه الطريقة'],
  ['Internal server error', 'Erreur interne du serveur', 'خطأ داخلي في الخادم'],
  ['Please sign in', 'Veuillez vous connecter', 'يرجى تسجيل الدخول'],
  ['You do not have access to this school', "Vous n'avez pas accès à cet établissement", 'ليس لديك صلاحية الوصول إلى هذه المؤسسة'],
  ['You have read-only access to this school', 'Vous avez un accès en lecture seule à cet établissement', 'لديك صلاحية اطلاع فقط على هذه المؤسسة'],
  ['Only the super admin can do this', 'Seul le super administrateur peut le faire', 'لا يمكن القيام بهذا إلا للمشرف العام'],
  ['{label} belongs to a different school', '{label} appartient à un autre établissement', '{label} تابع لمؤسسة أخرى'],
  ['Invalid email', 'E-mail invalide', 'بريد إلكتروني غير صالح'],
  ['Password must be at least 8 characters', 'Le mot de passe doit contenir au moins 8 caractères', 'يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل'],
  ['Password is too long', 'Le mot de passe est trop long', 'كلمة المرور طويلة جدًا'],
  ['Too many failed attempts. Try again in 15 minutes.', 'Trop de tentatives échouées. Réessayez dans 15 minutes.', 'محاولات فاشلة كثيرة. أعد المحاولة بعد 15 دقيقة.'],
  ['Name is required', 'Le nom est obligatoire', 'الاسم مطلوب'],
  ['Setup has already been completed', 'La configuration est déjà faite', 'تم الإعداد بالفعل'],
  ['Wrong email or password', 'E-mail ou mot de passe incorrect', 'البريد الإلكتروني أو كلمة المرور غير صحيحة'],
  ['Current password is wrong', 'Le mot de passe actuel est incorrect', 'كلمة المرور الحالية غير صحيحة'],
  ['Level belongs to a different school', 'Le niveau appartient à un autre établissement', 'المستوى تابع لمؤسسة أخرى'],
  ['Equipment needs a name', "L'équipement doit avoir un nom", 'يجب أن يكون للتجهيز اسم'],
  ['Capacity must be at least 1', 'La capacité doit être au moins 1', 'يجب أن تكون السعة 1 على الأقل'],
  ['Tag: at most 12 characters', 'Code : 12 caractères au plus', 'الرمز: 12 حرفًا كحد أقصى'],
  ['Hours: at least 1', 'Heures : au moins 1', 'الساعات: 1 على الأقل'],
  ['Send subjects or items', 'Envoyez des matières', 'أرسل المواد'],
  ['Some subjects belong to a different school than this level', "Certaines matières appartiennent à un autre établissement que ce niveau", 'بعض المواد تابعة لمؤسسة غير مؤسسة هذا المستوى'],
  ['School name is required', "Le nom de l'établissement est obligatoire", 'اسم المؤسسة مطلوب'],
  ['This school still has teachers, subjects, levels or classes. Remove them first.', "Cet établissement a encore des enseignants, matières, niveaux ou classes. Supprimez-les d'abord.", 'ما زال لهذه المؤسسة أساتذة أو مواد أو مستويات أو أقسام. احذفها أولًا.'],
  ['Teacher does not teach this subject', "L'enseignant n'enseigne pas cette matière", 'الأستاذ لا يدرّس هذه المادة'],
  ['Teacher is already assigned to this class for this subject', "L'enseignant est déjà affecté à cette classe pour cette matière", 'الأستاذ معيَّن بالفعل لهذا القسم في هذه المادة'],
  ['Use HH:MM', 'Utilisez HH:MM', 'استعمل HH:MM'],
  ['Start time must be before end time', "L'heure de début doit précéder l'heure de fin", 'يجب أن يسبق وقت البداية وقت النهاية'],
  ['A period must end after it starts', 'Un créneau doit finir après avoir commencé', 'يجب أن تنتهي الحصة بعد بدايتها'],
  ['Overlaps the {start}–{end} slot on the same day', 'Chevauche le créneau {start}–{end} du même jour', 'يتداخل مع حصة {start}–{end} في اليوم نفسه'],
  ['Periods {a}–{b} and {c}–{d} overlap', 'Les créneaux {a}–{b} et {c}–{d} se chevauchent', 'الحصتان {a}–{b} و{c}–{d} متداخلتان'],
  ['Choose at least one day', 'Choisissez au moins un jour', 'اختر يومًا واحدًا على الأقل'],
  ['Add at least one period', 'Ajoutez au moins un créneau', 'أضف حصة واحدة على الأقل'],
  ['There must always be at least one active super admin', 'Il doit toujours y avoir au moins un super administrateur actif', 'يجب أن يوجد دائمًا مشرف عام نشط واحد على الأقل'],
  ['Unknown school in access list', "Établissement inconnu dans la liste d'accès", 'مؤسسة غير معروفة في قائمة الصلاحيات'],
  ['You cannot delete your own account', 'Vous ne pouvez pas supprimer votre propre compte', 'لا يمكنك حذف حسابك'],
  ['Phone: at most 30 characters', 'Téléphone : 30 caractères au plus', 'الهاتف: 30 حرفًا كحد أقصى'],
  ['Phone: use digits, spaces and +', 'Téléphone : utilisez des chiffres, des espaces et +', 'الهاتف: استعمل الأرقام والمسافات و+'],
  ['Full name is required', 'Le nom complet est obligatoire', 'الاسم الكامل مطلوب'],
  ['Guardian: full name is required', 'Responsable : le nom complet est obligatoire', 'الولي: الاسم الكامل مطلوب'],
  ['That class belongs to a different school', 'Cette classe appartient à un autre établissement', 'هذا القسم تابع لمؤسسة أخرى'],
  ['{cls} still has {n} students: move or remove them first', "{cls} a encore {n} élèves : déplacez-les ou supprimez-les d'abord", 'ما زال في {cls} {n} تلميذ: انقلهم أو احذفهم أولًا'],
  ['Class', 'Classe', 'القسم'],
  ['These subjects are shared by all {n} class(es) in {label}', 'Ces matières sont communes aux {n} classe(s) de {label}', 'هذه المواد مشتركة بين كل الأقسام الـ{n} في {label}'],

  // ── Mobile accounts and class life ─────────────────────────────────────────
  ['Student', 'Élève', 'التلميذ'], ['Report', 'Signalement', 'البلاغ'],
  ['Enter your sign-in name', "Saisissez votre identifiant", 'أدخل اسم الدخول'],
  ['Wrong sign-in name or password', 'Identifiant ou mot de passe incorrect', 'اسم الدخول أو كلمة المرور غير صحيحة'],
  ['This is an admin account: sign in with the desktop app', "C'est un compte administrateur : connectez-vous avec l'application de bureau", 'هذا حساب مشرف: سجّل الدخول من تطبيق الحاسوب'],
  ['This is a teacher account: sign in with the teacher app', "C'est un compte enseignant : connectez-vous avec l'application enseignant", 'هذا حساب أستاذ: سجّل الدخول من تطبيق الأساتذة'],
  ['This is a student account: choose the student space', "C'est un compte élève : choisissez l'espace élève", 'هذا حساب تلميذ: اختر فضاء التلميذ'],
  ['This is a parent account: choose the parent space', "C'est un compte parent : choisissez l'espace parents", 'هذا حساب ولي: اختر فضاء الأولياء'],
  ['Sign-in name: at least 3 characters', 'Identifiant : au moins 3 caractères', 'اسم الدخول: 3 أحرف على الأقل'],
  ['Sign-in name: use letters, digits and . _ - + @', 'Identifiant : utilisez des lettres, des chiffres et . _ - + @', 'اسم الدخول: استعمل الحروف والأرقام و. _ - + @'],
  ['This sign-in name is already used', 'Cet identifiant est déjà utilisé', 'اسم الدخول هذا مستعمل بالفعل'],
  ['Reply: at most 1000 characters', 'Réponse : 1000 caractères au plus', 'الرد: 1000 حرف كحد أقصى'],
  ['Your report was reopened', 'Votre signalement a été rouvert', 'أُعيد فتح بلاغك'],
  ['Your report is being handled', 'Votre signalement est en cours de traitement', 'بلاغك قيد المعالجة'],
  ['Your report is fixed', 'Votre signalement est réglé', 'تمّ إصلاح ما أبلغت عنه'],
  ['This account cannot do this', 'Ce compte ne peut pas faire cela', 'لا يمكن لهذا الحساب القيام بذلك'],
  ['Use a date like 2026-09-15', 'Utilisez une date comme 2026-09-15', 'استعمل تاريخًا مثل 2026-09-15'],
  ['Semester 2 must start after the school year starts', "Le semestre 2 doit commencer après le début de l’année scolaire", 'يجب أن يبدأ السداسي الثاني بعد بداية السنة الدراسية'],
  ['The school year must end after semester 2 starts', "L’année scolaire doit finir après le début du semestre 2", 'يجب أن تنتهي السنة الدراسية بعد بداية السداسي الثاني'],
  ['The school year must end after it starts', "L’année scolaire doit finir après son début", 'يجب أن تنتهي السنة الدراسية بعد بدايتها'],
  ['{teacher} already teaches {subject} to {cls}: remove that assignment first', "{teacher} enseigne déjà {subject} à {cls} : retirez d'abord cette affectation", '{teacher} يدرّس بالفعل {subject} لـ{cls}: احذف ذلك الإسناد أولًا'],
  ['Another teacher already teaches this subject to this class', 'Un autre enseignant enseigne déjà cette matière à cette classe', 'أستاذ آخر يدرّس هذه المادة لهذا القسم بالفعل'],
  ['{cls} has {n} teachers for {subject}', '{cls} a {n} enseignants en {subject}', 'لـ{cls} {n} أساتذة في {subject}'],
  ['{teachers} all teach it: a subject in a class should have one teacher.', "{teachers} l'enseignent tous : une matière doit avoir un seul enseignant par classe.", '{teachers} يدرّسونها جميعًا: يجب أن يكون للمادة أستاذ واحد في القسم.'],
  ['Keep one of them for {subject} in {cls} and remove the others', 'Gardez-en un seul pour {subject} en {cls} et retirez les autres', 'احتفظ بواحد منهم لـ{subject} في {cls} واحذف الآخرين'],
  ['This student is not one of yours', "Cet élève n'est pas le vôtre", 'هذا التلميذ ليس من أبنائك'],
  ['Absent: {name}', 'Absent : {name}', 'غائب: {name}'],
  ['Lesson', 'Cours', 'الحصة'], ['Room', 'Salle', 'القاعة'],
  ['The school has not published the timetable yet', "L'établissement n'a pas encore publié l'emploi du temps", 'لم تنشر المؤسسة جدول الحصص بعد'],
  ['Generate the timetable before publishing it', "Générez l'emploi du temps avant de le publier", 'أنشئ جدول الحصص قبل نشره'],
  ['This is not one of your lessons', "Ce cours n'est pas l'un des vôtres", 'هذه الحصة ليست من حصصك'],
  ['This lesson does not take place on that day', "Ce cours n'a pas lieu ce jour-là", 'هذه الحصة لا تُقام في ذلك اليوم'],
  ['Attendance is taken on the day of the lesson', "L'appel se fait le jour du cours", 'يُسجَّل الحضور يوم الحصة'],
  ['A student is not in this class', "Un élève n'est pas dans cette classe", 'أحد التلاميذ ليس في هذا القسم'],
  ['Write the reason (at least 3 characters)', 'Écrivez le motif (au moins 3 caractères)', 'اكتب السبب (3 أحرف على الأقل)'],
  ['Choose the equipment', "Choisissez l'équipement", 'اختر التجهيز'],
  ['Describe the problem (at least 3 characters)', 'Décrivez le problème (au moins 3 caractères)', 'صف المشكلة (3 أحرف على الأقل)'],
  ['Photo: too large', 'Photo : trop grande', 'الصورة: كبيرة جدًا'],
  ['Photo: send a JPEG or PNG image', 'Photo : envoyez une image JPEG ou PNG', 'الصورة: أرسل صورة JPEG أو PNG'],
  ['Late: {name}', 'En retard : {name}', 'متأخر: {name}'],
  ['Sent out of class: {name}', 'Exclu du cours : {name}', 'مطرود من الحصة: {name}'],
];

type Compiled = { pattern: RegExp; names: string[]; fr: string; ar: string; weight: number };

const EXACT = new Map<string, { fr: string; ar: string }>();
const TEMPLATES: Compiled[] = [];
for (const [en, fr, ar] of MESSAGES) {
  const names = [...en.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  if (names.length === 0) {
    EXACT.set(en, { fr, ar });
    continue;
  }
  const literal = en.replace(/\{\w+\}/g, '');
  const source = en
    .split(/(\{\w+\})/)
    .map((part) => (/^\{\w+\}$/.test(part) ? '(.+?)' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    .join('');
  // the most specific templates (most fixed text) are tried first
  TEMPLATES.push({ pattern: new RegExp(`^${source}$`, 's'), names, fr, ar, weight: literal.length });
}
TEMPLATES.sort((a, b) => b.weight - a.weight);

/** A server message in this language; unknown texts (names, numbers…) come back unchanged. */
export const translate = (lang: Lang, text: string, depth = 0): string => {
  if (lang === 'en' || !text || depth > 4) return text;
  const exact = EXACT.get(text);
  if (exact) return exact[lang];
  for (const template of TEMPLATES) {
    const m = template.pattern.exec(text);
    if (!m) continue;
    const values = Object.fromEntries(template.names.map((name, i) => [name, translate(lang, m[i + 1], depth + 1)]));
    return template[lang].replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? '');
  }
  return text;
};

/** Reply fields that carry messages for people (never names or data). */
const MESSAGE_KEYS = new Set(['error', 'reason', 'title', 'body', 'detail', 'solutions', 'warnings', 'levelLabel', 'message']);

/** Translates the message fields of a reply, deep; everything else is left alone. */
export const translatePayload = (lang: Lang, payload: unknown, key?: string): unknown => {
  if (lang === 'en' || payload === null || typeof payload !== 'object') {
    return typeof payload === 'string' && key && MESSAGE_KEYS.has(key) ? translate(lang, payload) : payload;
  }
  if (Array.isArray(payload)) return payload.map((item) => translatePayload(lang, item, key));
  if (payload instanceof Date) return payload;
  return Object.fromEntries(Object.entries(payload).map(([k, v]) => [k, translatePayload(lang, v, k)]));
};
