import * as yup from 'yup';

// Empty inputs and stored nulls both mean "not set"
const optionalNumber = () =>
  yup
    .number()
    .transform((value, original) => (original === '' || original === null ? null : value))
    .typeError('Must be a number')
    .nullable()
    .optional();

// Teacher Validation Schema
export const teacherSchema = yup.object().shape({
  name: yup
    .string()
    .required('Teacher name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must not exceed 100 characters'),
  email: yup.string().nullable().optional().email('Please enter a valid email address'),
  phone: yup
    .string()
    .nullable()
    .optional()
    .matches(/^[\d\s()+-]+$/, {
      message: 'Please enter a valid phone number',
      excludeEmptyString: true,
    }),
  maxHoursPerWeek: yup
    .number()
    .typeError('Please enter a number of hours')
    .required('Weekly hours are required')
    .integer('Use whole hours')
    .min(1, 'At least 1 hour')
    .max(60, 'At most 60 hours'),
});

// Subject Validation Schema
export const subjectSchema = yup.object().shape({
  name: yup
    .string()
    .required('Subject name is required')
    .min(2, 'Subject name must be at least 2 characters')
    .max(100, 'Subject name must not exceed 100 characters'),
  code: yup
    .string()
    .nullable()
    .optional()
    .max(10, 'Subject code must not exceed 10 characters'),
});

// Level Validation Schema
export const levelSchema = yup.object().shape({
  levelNumber: yup
    .number()
    .typeError('Level number is required')
    .required('Level number is required')
    .min(1, 'Level number must be at least 1')
    .max(13, 'Level number must not exceed 13')
    .integer('Level number must be a whole number'),
  // free text: "Sciences expérimentales", "Lettres"…; empty = no section
  branch: yup.string().nullable().optional().max(60, 'At most 60 characters'),
  minStudents: optionalNumber()
    .min(0, 'Minimum students must be at least 0')
    .integer('Minimum students must be a whole number'),
  maxStudents: optionalNumber()
    .min(1, 'Maximum students must be at least 1')
    .integer('Maximum students must be a whole number')
    .test('max-at-least-min', 'Maximum students must be ≥ minimum students', function (max) {
      const { minStudents } = this.parent;
      return max == null || minStudents == null || max >= minStudents;
    }),
  totalStudents: optionalNumber()
    .min(0, 'Total students must be at least 0')
    .integer('Total students must be a whole number'),
});
