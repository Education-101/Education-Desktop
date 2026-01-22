import * as yup from "yup";

// Teacher Validation Schema
export const teacherSchema = yup.object().shape({
  name: yup
    .string()
    .required("Teacher name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must not exceed 100 characters"),
  email: yup.string().email("Please enter a valid email address").optional(),
  phone: yup
    .string()
    .matches(/^[\d\s\-\+\(\)]+$/, "Please enter a valid phone number")
    .optional(),
});

// Subject Validation Schema
export const subjectSchema = yup.object().shape({
  name: yup
    .string()
    .required("Subject name is required")
    .min(2, "Subject name must be at least 2 characters")
    .max(100, "Subject name must not exceed 100 characters"),
  code: yup
    .string()
    .max(20, "Subject code must not exceed 20 characters")
    .optional(),
  hoursPerWeek: yup
    .number()
    .required("Hours per week is required")
    .min(1, "Hours must be at least 1")
    .max(20, "Hours must not exceed 20"),
});

// Level Validation Schema
export const levelSchema = yup.object().shape({
  levelNumber: yup
    .number()
    .required("Level number is required")
    .min(1, "Level number must be at least 1")
    .max(12, "Level number must not exceed 12")
    .integer("Level number must be a whole number"),
  branch: yup
    .string()
    .max(50, "Branch name must not exceed 50 characters")
    .optional(),
});

// Class Validation Schema
export const classSchema = yup.object().shape({
  name: yup
    .string()
    .required("Class name is required")
    .min(1, "Class name must be at least 1 character")
    .max(50, "Class name must not exceed 50 characters"),
  levelId: yup
    .number()
    .required("Please select a level")
    .positive("Please select a valid level"),
  studentCount: yup
    .number()
    .optional()
    .min(0, "Student count cannot be negative")
    .max(200, "Student count seems too high")
    .integer("Student count must be a whole number"),
});
