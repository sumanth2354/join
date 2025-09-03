// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://kh86hou5u8.execute-api.ap-southeast-1.amazonaws.com/dev';

// Debug logging
console.log('🔧 API Configuration Debug:');
console.log('VITE_API_URL:', import.meta.env.VITE_API_URL);
console.log('API_BASE_URL:', API_BASE_URL);
console.log('Environment:', import.meta.env.NODE_ENV);
console.log('🔧 End Debug');

export const api = {
  // Auth endpoints
  login: `${API_BASE_URL}/api/auth/login`,
  register: `${API_BASE_URL}/api/auth/register`,
  me: `${API_BASE_URL}/api/auth/me`,
  forgotPassword: `${API_BASE_URL}/api/auth/forgot-password`,
  verifyResetOtp: `${API_BASE_URL}/api/auth/verify-reset-otp`,
  resetPassword: `${API_BASE_URL}/api/auth/reset-password`,
  googleAuth: `${API_BASE_URL}/api/auth/google`,
  verifyEmail: `${API_BASE_URL}/api/auth/verify-email`,
  resendOtp: `${API_BASE_URL}/api/auth/resend-otp`,
  
  // Course endpoints
  courses: `${API_BASE_URL}/api/courses`,
  course: (id: string) => `${API_BASE_URL}/api/courses/${id}`,
  courseSections: (id: string) => `${API_BASE_URL}/api/courses/${id}/sections`,
  courseLessons: (courseId: string, sectionId: string) => `${API_BASE_URL}/api/courses/${courseId}/sections/${sectionId}/lessons`,
  courseLesson: (courseId: string, sectionId: string, lessonId: string) => `${API_BASE_URL}/api/courses/${courseId}/sections/${sectionId}/lessons/${lessonId}`,
  
  // Enrollment endpoints
  enrollments: `${API_BASE_URL}/api/enrollments`,
  myCourses: `${API_BASE_URL}/api/enrollments/my-courses`,
  enrollmentProgress: (courseId: string) => `${API_BASE_URL}/api/enrollments/${courseId}/progress`,
  
  // Review endpoints
  reviews: `${API_BASE_URL}/api/reviews`,
  courseReviews: (courseId: string) => `${API_BASE_URL}/api/reviews/course/${courseId}`,
  userCourseReview: (courseId: string) => `${API_BASE_URL}/api/reviews/course/${courseId}/user`,
  
  // Payment endpoints
  createOrder: `${API_BASE_URL}/api/payments/create-order`,
  verifyPayment: `${API_BASE_URL}/api/payments/verify`,
  
  // Certificate endpoints
  requestCertificate: `${API_BASE_URL}/api/certificates/request`,
  
  // User endpoints
  userProfile: `${API_BASE_URL}/api/users/profile`,
  userDashboard: `${API_BASE_URL}/api/users/dashboard`,
  updateProfile: `${API_BASE_URL}/api/users/profile`,
  
  // Admin endpoints
  adminDashboard: `${API_BASE_URL}/api/admin/dashboard`,
  adminEnrollments: `${API_BASE_URL}/api/admin/enrollments`,
  adminPayments: `${API_BASE_URL}/api/admin/payments`,
  adminReviews: `${API_BASE_URL}/api/admin/reviews`,
  adminAnalytics: {
    userGrowth: `${API_BASE_URL}/api/admin/analytics/user-growth`,
    enrollmentsOverTime: `${API_BASE_URL}/api/admin/analytics/enrollments-over-time`,
    revenue: `${API_BASE_URL}/api/admin/analytics/revenue`,
    completionRates: `${API_BASE_URL}/api/admin/analytics/completion-rates`,
    topCourses: `${API_BASE_URL}/api/admin/analytics/top-courses`,
    certificatesIssued: `${API_BASE_URL}/api/admin/analytics/certificates-issued`
  },
  
  // Contact endpoints
  contact: `${API_BASE_URL}/api/contact`,
  freelanceApplication: `${API_BASE_URL}/api/contact/freelance`,
  
  // Resource endpoints
  resources: `${API_BASE_URL}/api/resources`,
  lessonResources: (lessonId: string) => `${API_BASE_URL}/api/resources/lesson/${lessonId}`,
  resource: (id: string) => `${API_BASE_URL}/api/resources/${id}`,
  
  // Media proxy
  mediaDrive: (id: string) => `${API_BASE_URL}/api/media/drive/${id}`,

  // Instructor endpoints
  instructors: `${API_BASE_URL}/api/users/instructors`
};

export default api; 