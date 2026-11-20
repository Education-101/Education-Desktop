# Education Desktop

Desktop app for running one or more schools: teachers, subjects, levels and
classes per school, with timetable generation and gap analysis on the roadmap.

## Architecture

```
 Desktop app (Electron)              Education server (server/)         PostgreSQL
 React → window.api → main process ──HTTP──▶ Fastify + Prisma ──────▶
           (no database access,               owns DATABASE_URL,
            no credentials)                   validates & scopes by school
```

Every admin runs the desktop app; only the server knows the database
credentials. Roles and logins (next phase) are enforced on the server, where
nobody can bypass them.

**Stack:** Electron · React 18 · Redux Toolkit · Tailwind — Fastify 5 · Prisma 7 · PostgreSQL · zod

## Setup

### 1. Server

```bash
cd server
npm install
cp .env.example .env          # then set DATABASE_URL
npx prisma migrate deploy     # apply migrations
npx prisma generate
npm run dev                   # http://127.0.0.1:4000
```

To try the app without a database, see [Try it with dummy data](#try-it-with-dummy-data).

### 2. Desktop app

```bash
npm install
cp .env.example .env          # API_URL, defaults to http://127.0.0.1:4000
npm run dev
```

`npm run server` from the repo root also starts the server.

## Try it with dummy data

No database needed: the demo runs a throwaway Postgres on your computer
(`server/.demo-db`) and never touches `DATABASE_URL`.

```bash
cd server
npm install
npm run demo            # first run creates the dummy data; later runs keep your changes
npm run demo:reset      # wipe and start over
```

Then start the desktop app (`npm run dev` in the repo root) and sign in with
password `demo-password`:

| Email | Role |
|---|---|
| owner@demo.school | Super admin |
| amal@demo.school | Admin: manages Al Noor, can only view Riverside |
| sami@demo.school | Admin: can only view Riverside |

Mobile app accounts (same password; for the apps that come next):

| Sign-in name | Space |
|---|---|
| teacher@demo.school | Teacher app (teaches 7A) |
| student@demo.school | Student space (Adam Haddad, 7A) |
| parent@demo.school | Parent space (Karim Haddad: Adam and Lina) |

- **Al Noor School**: 17 teachers, 9 classes, complete and healthy; its timetable is
  already generated (234 of 234 lessons).
- **Lycée Lkbir**: a Tunisian lycée, 1ère to 4ème année (Bac) with its sections:
  35 classes, 17 subjects, 64 teachers at max 20 h/week, Monday–Saturday. The
  timetable is not generated yet: open Timetable and press Generate.
- **Riverside Academy**: planted problems for the Issues page: English 4 h/week
  short, no Arabic teacher, too few classes for 95 students, an overfull class, an
  art teacher with too few available hours, more classes than rooms.

The data lives in `server/src/demo/seedDemo.ts`; `server/test/demo.test.ts` checks
it still behaves as described.

## Scripts

| Where | Command | What it does |
|---|---|---|
| root | `npm run dev` | Run the desktop app with hot reload |
| root | `npm run build` | Type-check, bundle and package the installer (`release/`) |
| root | `npm run lint` | ESLint for app and server (zero warnings allowed) |
| server | `npm run dev` | Run the API with reload |
| server | `npm test` | API tests + desktop↔server contract tests (in-memory Postgres) |
| server | `npm run typecheck` | TypeScript check |
| server | `npm run demo` | Local demo server with dummy data (`demo:reset` to start over) |
| root | `npm run demo` | Same, from the repo root |

## API layout

```
GET  /health
     /schools                         list, create
     /schools/:id                     update, delete (only when empty)
     /schools/:schoolId/teachers      list (?page&pageSize&search), create
     /schools/:schoolId/subjects      …same
     /schools/:schoolId/levels        …same, plus /levels/by-number
     /schools/:schoolId/teacher-classes
     /schools/:schoolId/dashboard
     /schools/:schoolId/analysis
     /schools/:schoolId/classes       list (?levelId), create
     /schools/:schoolId/classrooms    list, create (with tag and equipment)
     /schools/:schoolId/rooms/sync    preview / apply room counts
     /schools/:schoolId/equipment     equipment names in use (for suggestions)
     /schools/:schoolId/time-slots    list, add one; PUT .../time-slots/week replaces the week
     /classes/:id  /classrooms/:id  /time-slots/:id             update / delete
     /teachers/:id  /subjects/:id  /levels/:id                  update, delete
     /teachers/:id/subjects  /teachers/:id/availability  /teachers/:id/classes
     /levels/:id/subjects (PUT replaces the curriculum)  /classes/:id/subjects
     /teacher-classes/:teacherId/:classId/:subjectId           get, patch, delete
```

Every response is `{ success: true, data, … }` or `{ success: false, error }`
with a matching HTTP status.

## Project layout

```
electron/
  main.ts          app window + menu
  apiProxy.ts      forwards window.api calls to the server (only plain paths)
  preload.ts       exposes window.api to the renderer
  api/             one file per domain, each function = one API route
server/
  src/app.ts       routes + school scoping
  src/routes/      one file per domain
  src/lib/         errors, validation, scope helpers
  prisma/          schema + migrations
  test/            API and client contract tests
src/               React app (screens, Redux, hooks)
```

## Multi-school model

Every top-level record (teacher, subject, level, class, classroom, time slot,
timetable entry) belongs to a school. The active school is picked in the header
and every list/create call is scoped to it. Records from different schools can
never be linked together, and a school can only be deleted once it is empty.

## Issues & Solutions (analysis)

`GET /schools/:id/analysis` (page: **Issues**) checks a school and suggests fixes.
The logic is a pure function in `server/src/analysis/analyze.ts`, tested in
`server/test/analysis.test.ts`.

| Area | Checks |
|---|---|
| Teachers & hours | Weekly hours each subject needs (curriculum hours × classes) vs. what qualified active teachers can give. Teachers' hours are shared between their subjects with a max-flow calculation, so one teacher is never counted twice. Subjects nobody teaches. |
| Students & classes | Enough classes for the level's students at the max size; classes below the min size; class totals vs. the level total; over-full classes |
| Assignments | Classes missing a teacher per subject (with the best free teacher suggested), teachers over their weekly limit or availability, inactive teachers still assigned, assignments outside the curriculum |
| Rooms / schedule | Classes bigger than every room, more classes than rooms, a level's weekly hours longer than the timetable |
| Equipment | A subject needs equipment no room has, not enough equipped rooms for the hours that need them (e.g. PCs: 40 h/week needed), too many students per item (e.g. more than 2 students per PC) |

## Timetable generator

`POST /schools/:id/timetable/generate` (page: **Timetable**) builds the week and
replaces the saved timetable. Logic: `server/src/timetable/generate.ts` (pure),
tests: `server/test/timetable.test.ts`.

- **Never broken:** a class, teacher or room is in one place per period; teachers
  only in their availability and within their weekly limit; rooms seat the class.
- **Preferred:** each subject on different days, early periods first (no gaps),
  each class in one home room.
- **Two-week cycle:** an every-week lesson holds its period in weeks A and B; a week-A
  and a week-B lesson of a class share one period (shown with an A / B badge). Teachers'
  limits hold in each week; Issues counts alternating hours as half on average.
- **Lessons per week** come from the level's curriculum, 1 period = 1 hour. When a
  class's subject has several teachers, an assignment's own hour limit is used and
  the rest is split evenly. Inactive teachers are ignored.
- Hardest lessons are placed first; a lesson that fits nowhere tries to move the
  lessons blocking a period. Several orderings run from a fixed seed and the best is
  kept, so the same data always gives the same timetable.
- Anything not placed is reported with the reason (no teacher assigned, weekly limit
  reached, no common free period, no room big enough).

## From the basics to a timetable in one click

Enter only what a school really knows:

1. **Classrooms → room counts**: ordinary rooms, computer labs, technology workshops,
   science and physics labs, sports halls (also on the School form). Applying creates
   the rooms with a tag and their usual equipment (Salle 1 = S1 with a projector,
   Labo Informatique 1 = INF1 with 15 PCs…) and asks before removing any. Then edit any
   room: name, tag, seats, and its equipment — standard items (PCs with a number,
   projector / smart board, lab benches physique / SVT, sports ground / gym) or any
   item you type.
2. **Levels**: total students and the maximum per class, plus their subjects — each with
   its own hours (4 bac technique: 4 h mécanique; 4 lettres: 2 h arabe) and its week:
   *every week*, or *week A* / *week B* for subjects that alternate in the same period
   (1ère: Pensée islamique in week A, Éducation artistique in week B).
3. **Subjects**: the equipment each one needs, if any (Informatique → PCs,
   Technologie → Technology workshop, Éducation physique → Sports ground / gym).
   Their lessons go only to rooms that have it.
4. **Teachers**: their subjects and weekly limit.
5. **Weekly schedule**: days and periods.

Then **Timetable → Generate** with *Create classes from each level's total students* and
*Assign teachers where a class has none* ticked. It creates the classes, gives every
class subject a qualified teacher with free hours (never over their limit), and builds
the timetable with each subject only in rooms that have its equipment (timetable cells
show the room tag). The **Issues** page warns when there are not enough equipped rooms
for the hours that need them.

The demo's Lycée Lkbir is entered exactly this way (no classes, no assignments): one
Generate gives 35 classes, 390 assignments and all 1010 weekly lessons.

## Exam timetables

Page: **Exams**. Logic: `server/src/exams/generate.ts` (pure), tests: `server/test/exams.test.ts`.

1. **Levels → Assign Subjects**: mark each level's **main** subjects with the star
   (bac Math: Mathématiques and Sciences physiques; Lettres: Arabe, Français,
   Philosophie…) and set the exam lengths for main and other subjects (e.g. 120 / 60 min).
   One subject can have its own length.
2. **Exams → New exam session**, one per semester: first and last day, the weekdays with
   exams, the daily sittings (e.g. 08:00–10:00, 10:30–12:30, 14:00–16:00) and how many
   supervisors each room needs (1, 2…).
3. **Plan exams**. Every class of a level sits a subject's exam at the same time, each class
   in its own room big enough for it, with that many supervisors (any free teacher, shared
   evenly; teachers' availability is respected). A level has one exam at a time, main
   subjects start the session but never on two exam days in a row (a lighter exam goes
   between them), and at most one exam a day while days are free. Exams are spread over
   the day's sittings (the least crowded first), so rooms and supervisors stay free for
   moving exams by hand. Anything that
   can't be planned is listed with the reason (no sitting long enough, not enough rooms or
   supervisors, no free sitting left).

View the plan like the weekly timetable — one table per week, days across and sittings
down, one colour per subject — by level (each class with its room; supervisors on hover or
with *Show supervisors*), by class (the class's own exam table, e.g. 1A), or by supervisor
(their duties). **Print all classes**
prints one page per class.

**Move an exam by dragging it** to another day or sitting (by level or by class view): the
whole level moves; dropped on the level's other exam, the two swap. Rooms and supervisors
are kept when free at the new time, otherwise replaced; a move that would break a rule is
refused with the reason (doesn't fit the sitting, no free room, not enough supervisors).

     /schools/:schoolId/exam-sessions          list, create
     /exam-sessions/:id                        update, delete
     /exam-sessions/:id/timetable              the saved exam timetable
     /exam-sessions/:id/generate               plan it (replaces the saved one)
     /exam-sessions/:id/move                   move / swap one level's exam

The demo's Lycée Lkbir has its main subjects marked and two sessions (Semester 1 and
Semester 2 exams, 2 supervisors a room): after the one-click timetable, **Plan exams**
places all 175 exams (390 class exams, 780 supervisions).

## Languages

English, French and Arabic. Pick one in the window's **Language** menu (next to Help) or in
Settings; the app remembers it, and the menu bar follows the language too. Arabic turns every screen right-to-left.

- **Screens**: `src/i18n/` — `t('English text')` shows the text in the chosen language
  (`fr.ts`, `ar.ts` are keyed by the English text; `tn()` for singular/plural).
- **Server messages** (errors, Issues, reasons something couldn't be placed): the desktop
  app sends the language with each request; `server/src/lib/i18n.ts` translates the reply's
  message fields, keeping names and numbers.
- Tests (`server/test/i18n.test.ts`, `serverI18n.test.ts`) fail if a screen text has no French
  or Arabic translation, or if the demo schools' Issues still contain English.

## Students and their contacts

**Student groups → Students** under each class: each student's full name and phone, and the
father, mother and another responsible person with their phones, to call when needed. A class
that still has students can't be deleted (its contacts would be lost).

     /classes/:classId/students   list, add (with guardians)
     /students/:id                update (guardians replaced, may move class), delete

## Students, attendance and reports

- **Students** (menu): every student of the school, searchable by name, parent or phone, filtered
  by class or "not in a class yet". Add a student here without a class and place them later, or
  from a class as before. Each student's page shows their contacts, their **app accounts**,
  totals (absences, late arrivals, times sent out, lessons present), the times they were sent out
  of class with the teacher's reason, and their absences, which an admin can **correct** (e.g. a
  doctor's note).
- **App accounts**: a student, each parent and each teacher (Teachers → phone icon) can get an
  account for the mobile apps. The sign-in name defaults to the phone number (a teacher's: their
  email); the admin gets a one-time password to hand over, and the app asks for a new one at the
  first sign-in. A parent with several children has one account: giving a second child's parent
  the same sign-in name links that child. Each app takes only its own kind of account
  (`POST /auth/login` with `space`: admin, teacher, student or parent).
- **Student feedback** (menu): students sent out of class (new ones highlighted; the menu badge
  counts them) and absences / late arrivals, filtered by class, teacher and dates.
- **Equipment reports** (menu): what teachers report broken, by room and status (new → in
  progress → fixed) with a reply to the teacher, who gets a notification.

Teachers record attendance, send students out and report equipment from the teacher app (below).

## Student and parent app

The mobile app lives next to this project, in `../Education-Family` (see its README). It signs in
with `space: student` or `space: parent` and uses these routes, open to STUDENT and PARENT
accounts only; each checks the student is the caller or one of their children:

     /me/children                        the student, or the parent's children
     /me/students/:id/timetable?date=    the class's lessons for that week (A or B)
     /me/students/:id/attendance         totals, absences / late arrivals, exclusions
     /me/notifications                   the account's notices (+ unread count); POST .../read
     /me/push-token                      POST / DELETE this phone's Expo push token

Weeks A and B follow the calendar: odd ISO weeks are week A, even ones week B
(`server/src/lib/weeks.ts`). A notice is stored for the app's list and pushed to the account's
phones in their app's language (off in tests, or with `PUSH=off`). For phones on the Wi-Fi, start
the demo with `HOST=0.0.0.0`; the demo also answers browser previews of the app (CORS).

     /schools/:schoolId/students           all students (?search, ?classId=<id>|none), add
     /students/:id                         the student's page (history and accounts)
     /students/:id/account                 POST create / new password, DELETE
     /guardians/:id/account                (same, parent space)
     /teachers/:id/account                 GET, POST, DELETE (teacher app)
     /schools/:schoolId/attendance         absences (?status, ?classId, ?teacherId, ?from, ?to)
     /attendance/:id                       PUT: an admin's correction
     /schools/:schoolId/exclusions         students sent out; POST .../exclusions/seen
     /schools/:schoolId/equipment-reports  reports; /equipment-reports/:id GET (photo), PUT
     /schools/:schoolId/inbox              counts for the menu badges

## Teacher app

The teacher app lives in `../Education-Teacher` (see its README). It signs in with
`space: teacher` and uses these routes, open to TEACHER accounts only:

     /teacher/day?date=                     the teacher's lessons that day (week A/B), with attendance state
     /teacher/lessons/:id?date=             a lesson (timetable entry): the class list and marks
     /teacher/lessons/:id/attendance        PUT the marks (today only, own lessons, own students)
     /teacher/lessons/:id/exclusions        POST: send a student out with the reason (today only)
     /teacher/rooms                         the school's rooms and their equipment
     /teacher/reports                       GET own reports; POST a report (photo: JPEG/PNG data URL)

A new absence or late arrival, and a student sent out, notify the student's parents and the
student (`lib/notify.ts`); the exclusion also shows as new in **Student feedback**. Saving the
same marks again notifies no one twice. The demo gives every Al Noor class a short class list.

## Account emails

Students and parents have an email next to their phone (Students → a student → Edit). When an
admin creates an app account or gives a new password, the sign-in name and one-time password are
emailed to the person (teacher, student or parent) in the admin's language; the sign-in name
defaults to the email, else the phone number. The desktop app says where the email went.

To really send, set a mail server for the server (for example in `server/.env`):

    SMTP_HOST=smtp.gmail.com
    SMTP_PORT=587
    SMTP_USER=school@example.com
    SMTP_PASS=an-app-password
    MAIL_FROM="Al Noor School <school@example.com>"

Without one, each email is saved as an .html file in `server/.outbox` (set `MAIL_OUTBOX` to
change the folder) and the desktop app says so, so the details can also be given by hand.
