import 'dotenv/config';
import { createDb } from './db';

const prisma = createDb(process.env.DATABASE_URL ?? '');


async function main() {
  // Optional: clean previous data
  // await prisma.teacher.deleteMany();

  // Everything below belongs to one demo school
  const school =
    (await prisma.school.findFirst({ where: { name: 'Demo School' } })) ??
    (await prisma.school.create({ data: { name: 'Demo School' } }));
  const schoolId = school.id;

  // First, make sure subjects exist (or create them)
  const subjectsData = [
    { name: 'Mathematics' },
    { name: 'Statistics' },
    { name: 'Physics' },
    { name: 'Chemistry' },
    { name: 'English Literature' },
    { name: 'Biology' },
    { name: 'History' },
    { name: 'Geography' },
  ];

  for (const s of subjectsData) {
    await prisma.subject.upsert({
      where: { schoolId_name: { schoolId, name: s.name } },
      update: {},
      create: { ...s, schoolId },
    });
  }

  // Get all subjects from DB to use their IDs
  const allSubjects = await prisma.subject.findMany({ where: { schoolId } });

  const teachersData = [
    {
      name: 'Sarah Johnson',
      email: 'sarah.johnson@school.com',
      phone: '+1 (555) 123-4567',
      status: 'Active',
      subjects: ['Mathematics', 'Statistics'],
    },
    {
      name: 'Michael Chen',
      email: 'michael.chen@school.com',
      phone: '+1 (555) 234-5678',
      status: 'Active',
      subjects: ['Physics', 'Chemistry'],
    },
    {
      name: 'Emily Davis',
      email: 'emily.davis@school.com',
      phone: '+1 (555) 345-6789',
      status: 'Active',
      subjects: ['English Literature'],
    },
    {
      name: 'David Wilson',
      email: 'david.wilson@school.com',
      phone: '+1 (555) 456-7890',
      status: 'Inactive',
      subjects: ['Chemistry', 'Biology'],
    },
    {
      name: 'Jennifer Martinez',
      email: 'jennifer.martinez@school.com',
      phone: '+1 (555) 567-8901',
      status: 'Active',
      subjects: ['History', 'Geography'],
    },
  ];

   for (const t of teachersData) {
     // Map subject names to IDs
     const subjectConnect = t.subjects.map((name) => {
       const sub = allSubjects.find((s) => s.name === name);
       if (!sub) throw new Error(`Subject not found: ${name}`);

       // FIX: Create the entry in the join table
       return {
         subject: {
           connect: { id: sub.id },
         },
       };
     });

     await prisma.teacher.create({
       data: {
         schoolId,
         name: t.name,
         email: t.email,
         phone: t.phone,
         status: t.status,
         subjects: {
           create: subjectConnect, // Change 'connect' to 'create' for the join table
         },
       },
     });
   }


  console.log('Teachers and subjects linked successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
