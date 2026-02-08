import * as yup from 'yup';
import { branchType } from '../types/levelTypes';

// Teacher Validation Schema
export const teacherSchema = yup.object().shape({
  name: yup
    .string()
    .required('Teacher name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must not exceed 100 characters'),
  email: yup.string().email('Please enter a valid email address').optional(),
  phone: yup
    .string()
    .matches(/^[\d\s\-\+\(\)]+$/, 'Please enter a valid phone number')
    .optional(),
  maxHoursPerWeek: yup
    .string()
    .matches(/^\d+$/, 'Please enter numbers only')
    .optional(),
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
    .max(3, 'Subject code must not exceed 3 characters')
    .optional(),
});

// Level Validation Schema
export const levelSchema = yup.object().shape({
  levelNumber: yup
    .number()
    .required('Level number is required')
    .min(1, 'Level number must be at least 1')
    .max(4, 'Level number must not exceed 4')
    .integer('Level number must be a whole number'),

  branch: yup
    .mixed<branchType>()
    .required('Level branch is required')
    .oneOf(Object.values(branchType), 'Select a valid branch'),
  minStudents: yup
    .number()
    .required('Level min students is required')
    .typeError('Minimum students must be a number')
    .min(0, 'Minimum students must be at least 0')
    .integer('Minimum students must be a whole number'),
  maxStudents: yup
    .number()
    .required('Level max students is required')
    .typeError('Maximum students must be a number')
    .min(yup.ref('minStudents'), 'Maximum students must be ≥ minimum students')
    .integer('Maximum students must be a whole number'),
  totalStudents: yup
    .number()
    .typeError('Total students must be a number')
    .min(0, 'Total students must be at least 0')
    .integer('Total students must be a whole number')
    .optional(),
});
// Class Validation Schema
export const classSchema = yup.object().shape({
  name: yup
    .string()
    .required('Class name is required')
    .min(1, 'Class name must be at least 1 character')
    .max(50, 'Class name must not exceed 50 characters'),
  levelId: yup
    .number()
    .required('Please select a level')
    .positive('Please select a valid level'),
  studentCount: yup
    .number()
    .optional()
    .min(0, 'Student count cannot be negative')
    .max(200, 'Student count seems too high')
    .integer('Student count must be a whole number'),
});
